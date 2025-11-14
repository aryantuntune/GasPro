/**
 * INTEGRATION GUIDE: Parameter Master with SV Page
 *
 * This file shows how to integrate Parameter Master with the Subscription Voucher (SV) form
 * to automatically populate bill items when a parameter is selected.
 *
 * Steps to integrate:
 * 1. Copy the code sections marked below into your SubscriptionVoucherPage.tsx
 * 2. Update API endpoints to match your setup
 * 3. Ensure you have axios configured
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';

// ============================================
// SECTION 1: Type Definitions
// Add these to your SubscriptionVoucherPage.tsx
// ============================================

interface ParameterMaster {
  CompanyCode: number;
  BranchCode: number;
  ParameterMasterID: bigint;
  ParameterCode: string;
  ParameterName: string;
  ParameterDescription?: string;
  Category?: string;
  BasePrice?: number;
  DefaultQuantity?: number;
  DisplayOrder?: number;
  ActiveFlag: string;
  ParameterItems?: ParameterItem[];
}

interface ParameterItem {
  ParameterItemID: bigint;
  ProductID: number;
  ItemDescription?: string;
  ItemQuantity: number;
  ItemRate?: number;
  IsIncluded: string;
  DisplayOrder?: number;
  Amount?: number; // Calculated: ItemQuantity * ItemRate
}

interface SVBillItem {
  LineItemID: number;
  ItemDescription: string;
  ItemType: string; // 'PRODUCT' or 'CHARGE'
  ProductID?: number;
  Quantity: number;
  Rate: number;
  Amount: number;
  TaxRate?: number;
  TaxAmount?: number;
}

// ============================================
// SECTION 2: Hook for Parameter Management
// Add this hook inside SubscriptionVoucherPage component
// ============================================

const useParameterMaster = (companyId: number, branchCode: number) => {
  const [parameters, setParameters] = useState<ParameterMaster[]>([]);
  const [selectedParameterId, setSelectedParameterId] = useState<bigint | null>(null);
  const [selectedParameter, setSelectedParameter] = useState<ParameterMaster | null>(null);
  const [billItemsFromParameter, setBillItemsFromParameter] = useState<ParameterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch all parameters
  useEffect(() => {
    const fetchParameters = async () => {
      try {
        const response = await axios.get(
          `/api/companies/${companyId}/parameter-masters?branchCode=${branchCode}`,
        );
        setParameters(response.data.data || []);
        setError('');
      } catch (err) {
        setError('Failed to load parameters');
        console.error(err);
      }
    };

    fetchParameters();
  }, [companyId, branchCode]);

  // When parameter is selected, fetch its items
  const handleParameterSelect = async (parameterId: bigint) => {
    setLoading(true);
    try {
      // Get parameter details
      const paramResponse = await axios.get(
        `/api/companies/${companyId}/parameter-masters/${parameterId}?branchCode=${branchCode}`,
      );
      const param = paramResponse.data.data;
      setSelectedParameter(param);
      setSelectedParameterId(parameterId);

      // Get bill items (only IsIncluded = 'Y')
      const itemsResponse = await axios.get(
        `/api/companies/${companyId}/parameter-masters/${parameterId}/bill-items?branchCode=${branchCode}`,
      );
      const items = itemsResponse.data.data || [];
      setBillItemsFromParameter(items);

      setError('');
    } catch (err) {
      setError('Failed to load parameter items');
      console.error(err);
      setBillItemsFromParameter([]);
    } finally {
      setLoading(false);
    }
  };

  // Clear parameter selection
  const clearParameter = () => {
    setSelectedParameterId(null);
    setSelectedParameter(null);
    setBillItemsFromParameter([]);
  };

  return {
    parameters,
    selectedParameterId,
    selectedParameter,
    billItemsFromParameter,
    loading,
    error,
    handleParameterSelect,
    clearParameter,
  };
};

// ============================================
// SECTION 3: Parameter Selection UI Component
// Add this component to your SV form
// ============================================

interface ParameterSelectionProps {
  parameters: ParameterMaster[];
  selectedParameterId: bigint | null;
  loading: boolean;
  error: string;
  onSelect: (parameterId: bigint) => void;
  onClear: () => void;
}

const ParameterSelection: React.FC<ParameterSelectionProps> = ({
  parameters,
  selectedParameterId,
  loading,
  error,
  onSelect,
  onClear,
}) => {
  return (
    <div className="parameter-selection-section">
      <h3>Select Parameter (Optional)</h3>
      <p style={{ fontSize: '12px', color: '#666' }}>
        Selecting a parameter will auto-populate bill items with products
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-group" style={{ marginBottom: '15px' }}>
        <label>Parameter *</label>
        <select
          value={selectedParameterId?.toString() || ''}
          onChange={(e) => {
            const value = e.target.value;
            if (value) {
              onSelect(BigInt(value));
            } else {
              onClear();
            }
          }}
          disabled={loading}
          style={{
            padding: '10px',
            borderRadius: '4px',
            border: '1px solid #ddd',
            width: '100%',
            fontFamily: 'inherit',
          }}
        >
          <option value="">-- No Parameter --</option>
          {parameters.map((param) => (
            <option key={param.ParameterMasterID.toString()} value={param.ParameterMasterID.toString()}>
              {param.ParameterName} (₹{param.BasePrice || 0})
            </option>
          ))}
        </select>
      </div>

      {loading && <p style={{ color: '#666', fontStyle: 'italic' }}>Loading...</p>}
    </div>
  );
};

// ============================================
// SECTION 4: Bill Items Display
// Add this to show items from parameter
// ============================================

interface BillItemsDisplayProps {
  items: ParameterItem[];
  selectedParameterName?: string;
  onItemsUpdate?: (items: SVBillItem[]) => void;
}

const BillItemsDisplay: React.FC<BillItemsDisplayProps> = ({
  items,
  selectedParameterName,
  onItemsUpdate,
}) => {
  const [editableItems, setEditableItems] = useState<ParameterItem[]>(items);

  useEffect(() => {
    setEditableItems(items);
  }, [items]);

  // Handle quantity change (editable)
  const handleQuantityChange = (index: number, newQty: number) => {
    const updated = [...editableItems];
    updated[index].ItemQuantity = newQty;
    setEditableItems(updated);

    // Notify parent component
    if (onItemsUpdate) {
      const svBillItems = updated.map((item, idx) => ({
        LineItemID: idx,
        ItemDescription: item.ItemDescription || '',
        ItemType: 'PRODUCT',
        ProductID: item.ProductID,
        Quantity: item.ItemQuantity,
        Rate: item.ItemRate || 0,
        Amount: item.ItemQuantity * (item.ItemRate || 0),
      }));
      onItemsUpdate(svBillItems);
    }
  };

  if (items.length === 0) {
    return null;
  }

  const total = items.reduce((sum, item) => sum + (item.Amount || 0), 0);

  return (
    <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '4px' }}>
      <h4>
        Bill Items from Parameter
        {selectedParameterName && ` - ${selectedParameterName}`}
      </h4>

      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '14px',
      }}>
        <thead>
          <tr style={{ backgroundColor: '#f0f0f0', borderBottom: '2px solid #ddd' }}>
            <th style={{ padding: '10px', textAlign: 'left' }}>Item Description</th>
            <th style={{ padding: '10px', textAlign: 'center' }}>Qty (Editable)</th>
            <th style={{ padding: '10px', textAlign: 'right' }}>Rate</th>
            <th style={{ padding: '10px', textAlign: 'right' }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {editableItems.map((item, index) => (
            <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '10px' }}>
                {item.ItemDescription}
              </td>
              <td style={{ padding: '10px', textAlign: 'center' }}>
                <input
                  type="number"
                  value={item.ItemQuantity}
                  onChange={(e) => handleQuantityChange(index, parseInt(e.target.value) || 1)}
                  min="1"
                  style={{
                    width: '60px',
                    padding: '5px',
                    border: '1px solid #ddd',
                    borderRadius: '3px',
                    textAlign: 'center',
                  }}
                />
              </td>
              <td style={{ padding: '10px', textAlign: 'right' }}>
                ₹{(item.ItemRate || 0).toFixed(2)}
              </td>
              <td style={{ padding: '10px', textAlign: 'right', fontWeight: '600' }}>
                ₹{((item.ItemQuantity * (item.ItemRate || 0))).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{
        marginTop: '10px',
        padding: '10px',
        textAlign: 'right',
        fontSize: '16px',
        fontWeight: '600',
        backgroundColor: '#fff',
        borderTop: '2px solid #ddd',
      }}>
        Subtotal: ₹{total.toFixed(2)}
      </div>
    </div>
  );
};

// ============================================
// SECTION 5: Integration Example
// Show how to use in SubscriptionVoucherPage
// ============================================

/**
 * USAGE IN SubscriptionVoucherPage.tsx:
 *
 * const SubscriptionVoucherPage: React.FC = () => {
 *   const companyId = 1; // From your context/props
 *   const branchCode = 0;
 *   const [formValues, setFormValues] = useState({...});
 *   const [billItems, setBillItems] = useState<SVBillItem[]>([]);
 *
 *   // Use the parameter master hook
 *   const {
 *     parameters,
 *     selectedParameter,
 *     billItemsFromParameter,
 *     loading,
 *     error,
 *     handleParameterSelect,
 *     clearParameter,
 *   } = useParameterMaster(companyId, branchCode);
 *
 *   // Handle parameter items update
 *   const handleParameterItemsUpdate = (items: SVBillItem[]) => {
 *     // Merge with any manually added items
 *     setBillItems(items);
 *   };
 *
 *   // Calculate bill including parameter items
 *   const calculateBill = () => {
 *     const subtotal = billItems.reduce((sum, item) => sum + item.Amount, 0);
 *     const taxRate = 0.05; // 5% GST
 *     const taxAmount = subtotal * taxRate;
 *     const totalAmount = subtotal + taxAmount;
 *
 *     return {
 *       SubTotal: subtotal,
 *       TaxAmount: taxAmount,
 *       TotalAmount: totalAmount,
 *     };
 *   };
 *
 *   return (
 *     <form>
 *       {/* ... other form fields ... */}
 *
 *       {/* Add parameter selection component */}
 *       <ParameterSelection
 *         parameters={parameters}
 *         selectedParameterId={selectedParameter?.ParameterMasterID || null}
 *         loading={loading}
 *         error={error}
 *         onSelect={handleParameterSelect}
 *         onClear={clearParameter}
 *       />
 *
 *       {/* Show bill items from parameter */}
 *       <BillItemsDisplay
 *         items={billItemsFromParameter}
 *         selectedParameterName={selectedParameter?.ParameterName}
 *         onItemsUpdate={handleParameterItemsUpdate}
 *       />
 *
 *       {/* Show calculated bill */}
 *       {billItems.length > 0 && (
 *         <div>
 *           <h4>Bill Summary</h4>
 *           <p>Subtotal: ₹{calculateBill().SubTotal}</p>
 *           <p>Tax (5%): ₹{calculateBill().TaxAmount}</p>
 *           <p><strong>Total: ₹{calculateBill().TotalAmount}</strong></p>
 *         </div>
 *       )}
 *
 *       <button type="submit">Submit SV</button>
 *     </form>
 *   );
 * };
 */

// ============================================
// SECTION 6: Editable Fields Summary
// ============================================

/**
 * EDITABLE FIELDS IN PARAMETER MASTER:
 *
 * At Parameter Level (Can be edited):
 * ✅ ParameterName - Can be changed
 * ✅ ParameterDescription - Can be updated
 * ✅ Category - Can be modified
 * ✅ BasePrice - Can be adjusted
 * ✅ DefaultQuantity - Can be changed
 * ✅ DisplayOrder - Can be reordered
 * ❌ ParameterCode - Cannot edit (immutable, used as unique ID)
 *
 * At Item Level (Can be edited):
 * ✅ ItemDescription - Can be overridden
 * ✅ ItemQuantity - CAN BE EDITED IN BILL (editable in BillItemsDisplay)
 * ✅ ItemRate - Can be adjusted if needed
 * ✅ IsIncluded - Can change if item is optional or required
 * ✅ DisplayOrder - Can be reordered
 * ❌ ProductID - Cannot change (references product master)
 *
 * In SV Bill (After Parameter Selected):
 * ✅ Quantity - EDITABLE (users can change qty before finalizing)
 * ❌ Rate - Usually NOT editable (comes from product master)
 * ❌ Items - Cannot add/remove (fixed by parameter)
 *   - Exception: If IsIncluded='N', item can be toggled
 */

export { useParameterMaster, ParameterSelection, BillItemsDisplay };
