import React, { useState, useEffect } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import axios from '../../lib/axios';
import { Trash2, Edit2, Plus, X } from 'lucide-react';
import './ParameterMasterPage.css';

interface ParameterMaster {
  CompanyCode: number;
  BranchCode: number;
  ParameterMasterID: bigint;
  ParameterCode: string;
  ParameterName: string;
  ParameterDescription?: string;
  Category?: string;
  ActiveFlag: string;
  createdid?: string;
  createddate?: string;
  updatedid?: string;
  updateddate?: string;
  ParameterItems?: any[];
}

interface ParameterItem {
  ParameterItemID: bigint;
  ProductID: number;
  ItemDescription?: string;
  ItemQuantity: number;
  ItemRate?: number;
  IsIncluded: string;
  DisplayOrder?: number;
}

interface Product {
  CompanyCode: number;
  BranchCode: number;
  ProductID: number;
  ProductName: string;
  SalesRate?: number;
}

const ParameterMasterPage: React.FC = () => {
  const [parameters, setParameters] = useState<ParameterMaster[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<bigint | null>(null);
  const [selectedParameter, setSelectedParameter] = useState<ParameterMaster | null>(null);
  const [showItemForm, setShowItemForm] = useState(false);

  const companyId = 1;
  const branchCode = 0;
  const userId = 'admin';

  // Validation Schema - Simplified
  const validationSchema = Yup.object().shape({
    ParameterCode: Yup.string()
      .required('Parameter Code is required')
      .min(2, 'Code must be at least 2 characters'),
    ParameterName: Yup.string()
      .required('Parameter Name is required')
      .min(3, 'Name must be at least 3 characters'),
    ParameterDescription: Yup.string(),
    Category: Yup.string(),
  });

  // Fetch parameters
  const fetchParameters = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `/api/v1/companies/${companyId}/parameter-masters?branchCode=${branchCode}`,
      );
      setParameters(response.data.data || []);
      setError('');
    } catch (err) {
      setError('Failed to load parameters');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParameters();
  }, []);

  // Handle create/update parameter
  const handleSubmit = async (values: any, { resetForm }: any) => {
    try {
      if (editingId) {
        // Update
        await axios.put(
          `/api/v1/companies/${companyId}/parameter-masters/${editingId}?branchCode=${branchCode}&userId=${userId}`,
          values,
        );
        setSuccess('Parameter updated successfully');
      } else {
        // Create
        await axios.post(
          `/api/v1/companies/${companyId}/parameter-masters?branchCode=${branchCode}&userId=${userId}`,
          values,
        );
        setSuccess('Parameter created successfully');
      }

      resetForm();
      setShowForm(false);
      setEditingId(null);
      fetchParameters();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.message || 'Failed to save parameter';

      // Check for duplicate parameter code error
      if (errorMessage.includes('Unique constraint') || errorMessage.includes('parametercode')) {
        setError(`Parameter with code already exists. Please use a different Parameter Code.`);
      } else {
        setError(errorMessage);
      }
      console.error('Error saving parameter:', err);
      console.error('Error details:', err.response?.data);
    }
  };

  // Handle delete parameter
  const handleDelete = async (id: bigint) => {
    if (window.confirm('Are you sure you want to delete this parameter?')) {
      try {
        await axios.delete(
          `/api/v1/companies/${companyId}/parameter-masters/${id}?branchCode=${branchCode}`,
        );
        setSuccess('Parameter deleted successfully');
        fetchParameters();
        setTimeout(() => setSuccess(''), 3000);
      } catch (err) {
        setError('Failed to delete parameter');
        console.error(err);
      }
    }
  };

  // Handle edit
  const handleEdit = (param: ParameterMaster) => {
    setEditingId(param.ParameterMasterID);
    setShowForm(true);
  };

  // Handle view items
  const handleViewItems = (param: ParameterMaster) => {
    setSelectedParameter(param);
  };

  // Close forms
  const handleCloseForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleCloseItemForm = () => {
    setShowItemForm(false);
    setSelectedParameter(null);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Parameter Master</h1>
          <p className="page-subtitle">Manage parameter configurations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} />
          New Parameter
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <div className="loading">Loading parameters...</div>
      ) : (
        <div className="table-container">
          {parameters.length === 0 ? (
            <div className="empty-state">
              <p>No parameters found</p>
              <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                <Plus size={18} /> Create First Parameter
              </button>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Items</th>
                  <th>Created By</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {parameters.map((param) => (
                  <tr key={String(param.ParameterMasterID)}>
                    <td>
                      <span className="code-badge">{param.ParameterCode}</span>
                    </td>
                    <td>{param.ParameterName}</td>
                    <td>{param.Category || '-'}</td>
                    <td>
                      <button
                        className="link-button"
                        onClick={() => handleViewItems(param)}
                      >
                        {param.app_mast_parametermasteritems?.length || 0} items
                      </button>
                    </td>
                    <td>{param.createdid || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        className="btn-icon btn-warning"
                        onClick={() => handleEdit(param)}
                        title="Edit"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        className="btn-icon btn-danger"
                        onClick={() => handleDelete(param.ParameterMasterID)}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Parameter Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={handleCloseForm} style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000}}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{backgroundColor: 'white', borderRadius: '16px', maxWidth: '500px', width: '90%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.3)'}}>
            <div className="modal-header" style={{padding: '24px 32px', borderBottom: '2px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h2 style={{margin: 0, fontSize: '24px', fontWeight: 700, color: '#1a1a1a'}}>{editingId ? 'Edit Parameter' : 'Create Parameter'}</h2>
              <button className="btn-close" onClick={handleCloseForm} style={{background: 'none', border: 'none', cursor: 'pointer', padding: '8px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280'}}>
                <X size={20} />
              </button>
            </div>

            <Formik
              initialValues={
                editingId && parameters
                  ? {
                      ParameterCode: parameters.find(
                        (p) => p.ParameterMasterID === editingId,
                      )?.ParameterCode || '',
                      ParameterName: parameters.find(
                        (p) => p.ParameterMasterID === editingId,
                      )?.ParameterName || '',
                      ParameterDescription: parameters.find(
                        (p) => p.ParameterMasterID === editingId,
                      )?.ParameterDescription || '',
                      Category: parameters.find(
                        (p) => p.ParameterMasterID === editingId,
                      )?.Category || '',
                    }
                  : {
                      ParameterCode: '',
                      ParameterName: '',
                      ParameterDescription: '',
                      Category: '',
                    }
              }
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ errors, touched }) => (
                <Form className="form" style={{padding: '28px 32px', overflowY: 'auto', flex: 1}}>
                  <div className="form-group" style={{marginBottom: '20px'}}>
                    <label style={{display: 'block', fontWeight: 600, fontSize: '14px', color: '#1f2937', marginBottom: '8px'}}>Parameter Code *</label>
                    <Field
                      type="text"
                      name="ParameterCode"
                      placeholder="e.g., NEW_CONN_14.2"
                      disabled={!!editingId}
                      style={{width: '100%', padding: '12px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', color: '#1f2937', backgroundColor: 'white'}}
                      className={errors.ParameterCode && touched.ParameterCode ? 'error' : ''}
                    />
                    <ErrorMessage name="ParameterCode" component="div" style={{color: '#dc2626', fontSize: '13px', marginTop: '4px'}} />
                  </div>

                  <div className="form-group" style={{marginBottom: '20px'}}>
                    <label style={{display: 'block', fontWeight: 600, fontSize: '14px', color: '#1f2937', marginBottom: '8px'}}>Parameter Name *</label>
                    <Field
                      type="text"
                      name="ParameterName"
                      placeholder="e.g., New Connection 14.2kg with Stove"
                      style={{width: '100%', padding: '12px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', color: '#1f2937', backgroundColor: 'white'}}
                      className={errors.ParameterName && touched.ParameterName ? 'error' : ''}
                    />
                    <ErrorMessage name="ParameterName" component="div" style={{color: '#dc2626', fontSize: '13px', marginTop: '4px'}} />
                  </div>

                  <div className="form-group" style={{marginBottom: '20px'}}>
                    <label style={{display: 'block', fontWeight: 600, fontSize: '14px', color: '#1f2937', marginBottom: '8px'}}>Category</label>
                    <Field
                      as="select"
                      name="Category"
                      style={{width: '100%', padding: '12px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', color: '#1f2937', backgroundColor: 'white', cursor: 'pointer'}}
                    >
                      <option value="">-- Select Category --</option>
                      <option value="CYLINDER">CYLINDER</option>
                      <option value="CONNECTION">CONNECTION</option>
                      <option value="CHARGE">CHARGE</option>
                      <option value="DELIVERY">DELIVERY</option>
                      <option value="INSTALLATION">INSTALLATION</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                      <option value="ACCESSORIES">ACCESSORIES</option>
                      <option value="OTHER">OTHER</option>
                    </Field>
                  </div>

                  <div className="form-group" style={{marginBottom: '20px'}}>
                    <label style={{display: 'block', fontWeight: 600, fontSize: '14px', color: '#1f2937', marginBottom: '8px'}}>Description</label>
                    <Field
                      as="textarea"
                      name="ParameterDescription"
                      placeholder="Enter description..."
                      rows={3}
                      style={{width: '100%', padding: '12px 14px', border: '2px solid #e5e7eb', borderRadius: '8px', fontSize: '14px', color: '#1f2937', backgroundColor: 'white', resize: 'vertical', minHeight: '80px'}}
                    />
                  </div>

                  <div className="modal-footer" style={{padding: '20px 32px', borderTop: '2px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: '12px', backgroundColor: '#f9fafb'}}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleCloseForm}
                      style={{padding: '11px 24px', border: '2px solid #d1d5db', borderRadius: '8px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', backgroundColor: 'white', color: '#374151'}}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" style={{padding: '11px 24px', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: 'white', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'}}>
                      {editingId ? 'Update' : 'Create'}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      )}

      {/* Items Modal */}
      {selectedParameter && (
        <ParameterItemsModal
          parameter={selectedParameter}
          onClose={handleCloseItemForm}
          onRefresh={fetchParameters}
          companyId={companyId}
          branchCode={branchCode}
          userId={userId}
        />
      )}
    </div>
  );
};

// Parameter Items Modal Component
interface ParameterItemsModalProps {
  parameter: ParameterMaster;
  onClose: () => void;
  onRefresh: () => void;
  companyId: number;
  branchCode: number;
  userId: string;
}

const ParameterItemsModal: React.FC<ParameterItemsModalProps> = ({
  parameter,
  onClose,
  onRefresh,
  companyId,
  branchCode,
  userId,
}) => {
  const [items, setItems] = useState<ParameterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showEditItem, setShowEditItem] = useState(false);
  const [editingItem, setEditingItem] = useState<ParameterItem | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `/api/v1/companies/${companyId}/parameter-masters/${parameter.ParameterMasterID}/items?branchCode=${branchCode}`,
      );
      setItems(response.data.data || []);
    } catch (err) {
      setError('Failed to fetch items');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditItem = (item: ParameterItem) => {
    setEditingItem(item);
    setShowEditItem(true);
  };

  const handleDeleteItem = async (itemId: bigint) => {
    if (window.confirm('Are you sure you want to remove this item?')) {
      try {
        await axios.delete(
          `/api/v1/companies/${companyId}/parameter-masters/${parameter.ParameterMasterID}/items/${itemId}?branchCode=${branchCode}`,
        );
        setSuccess('Item removed successfully');
        fetchItems();
        onRefresh();
        setTimeout(() => setSuccess(''), 3000);
      } catch (err) {
        setError('Failed to delete item');
        console.error(err);
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Items - {parameter.ParameterName}</h2>
          <button className="btn-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="modal-body">
          <button
            className="btn btn-primary"
            onClick={() => setShowAddItem(true)}
          >
            <Plus size={16} /> Add Item
          </button>

          {loading ? (
            <p>Loading...</p>
          ) : items.length === 0 ? (
            <p className="text-muted">No items added yet</p>
          ) : (
            <div className="table-container" style={{overflowX: 'auto', width: '100%'}}>
              <table className="table table-sm" style={{width: '100%', tableLayout: 'auto'}}>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Packing</th>
                    <th>Unit</th>
                    <th>MRP</th>
                    <th>Sales Rate</th>
                    <th>GST%</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Amount</th>
                    <th>Include</th>
                    <th style={{ textAlign: 'center', minWidth: '120px', position: 'sticky', right: 0, backgroundColor: 'white', zIndex: 1 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={String(item.ParameterItemID)}>
                      <td>
                        <strong>{item.ProductName || '-'}</strong>
                      </td>
                      <td>{item.ProductCategoryID || '-'}</td>
                      <td>{item.Packing || '-'}</td>
                      <td>{item.UnitOfMeasure || '-'}</td>
                      <td>₹{(Number(item.MRP) || 0).toFixed(2)}</td>
                      <td>₹{(Number(item.SalesRate) || 0).toFixed(2)}</td>
                      <td>{(Number(item.GSTTax) || 0).toFixed(2)}%</td>
                      <td>{item.ItemQuantity}</td>
                      <td>₹{(Number(item.ItemRate) || 0).toFixed(2)}</td>
                      <td>₹{((item.ItemQuantity * (Number(item.ItemRate) || 0))).toFixed(2)}</td>
                      <td>{item.IsIncluded === 'Y' ? '✓ Yes' : '✗ No'}</td>
                      <td style={{ textAlign: 'center', minWidth: '120px', position: 'sticky', right: 0, backgroundColor: 'white', zIndex: 1 }}>
                        <button
                          className="btn-icon btn-warning"
                          onClick={() => handleEditItem(item)}
                          title="Edit"
                          style={{
                            marginRight: '8px',
                            padding: '6px 10px',
                            backgroundColor: '#ffc107',
                            border: '1px solid #ffc107',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            color: 'white',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn-icon btn-danger"
                          onClick={() => handleDeleteItem(item.ParameterItemID)}
                          title="Delete"
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#dc3545',
                            border: '1px solid #dc3545',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            color: 'white',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showAddItem && (
          <AddItemForm
            parameterId={parameter.ParameterMasterID}
            onClose={() => setShowAddItem(false)}
            onAdd={() => {
              setShowAddItem(false);
              fetchItems();
              onRefresh();
            }}
            companyId={companyId}
            branchCode={branchCode}
            userId={userId}
          />
        )}

        {showEditItem && editingItem && (
          <EditItemForm
            parameterId={parameter.ParameterMasterID}
            item={editingItem}
            onClose={() => {
              setShowEditItem(false);
              setEditingItem(null);
            }}
            onUpdate={() => {
              setShowEditItem(false);
              setEditingItem(null);
              fetchItems();
              onRefresh();
            }}
            companyId={companyId}
            branchCode={branchCode}
            userId={userId}
          />
        )}

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Add Item Form Component
interface AddItemFormProps {
  parameterId: bigint;
  onClose: () => void;
  onAdd: () => void;
  companyId: number;
  branchCode: number;
  userId: string;
}

const AddItemForm: React.FC<AddItemFormProps> = ({
  parameterId,
  onClose,
  onAdd,
  companyId,
  branchCode,
  userId,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState('');

  // Fetch products from Product Master
  useEffect(() => {
    const fetchProducts = async () => {
      setLoadingProducts(true);
      try {
        const response = await axios.get(
          `/api/v1/companies/${companyId}/products?branchCode=${branchCode}`,
        );
        setProducts(response.data.data || []);
      } catch (err) {
        setError('Failed to load products');
        console.error(err);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchProducts();
  }, []);

  const handleSubmit = async (values: any, { resetForm }: any) => {
    try {
      const selectedProduct = products.find(
        (p) => p.ProductID === parseInt(values.ProductID),
      );

      await axios.post(
        `/api/v1/companies/${companyId}/parameter-masters/${parameterId}/items?branchCode=${branchCode}&userId=${userId}`,
        {
          ProductID: parseInt(values.ProductID),
          ItemDescription: values.ItemDescription || selectedProduct?.ProductName || '',
          ItemQuantity: parseInt(values.ItemQuantity) || 1,
          ItemRate: parseFloat(values.ItemRate) || selectedProduct?.SalesRate || 0,
          IsIncluded: values.IsIncluded || 'Y',
          DisplayOrder: parseInt(values.DisplayOrder) || 0,
        },
      );
      resetForm();
      onAdd();
    } catch (err) {
      setError('Failed to add item');
      console.error(err);
    }
  };

  return (
    <div className="add-item-form">
      <Formik
        initialValues={{
          ProductID: '',
          ItemDescription: '',
          ItemQuantity: '1',
          ItemRate: '',
          IsIncluded: 'Y',
          DisplayOrder: '',
        }}
        validationSchema={Yup.object().shape({
          ProductID: Yup.string().required('Product is required'),
        })}
        onSubmit={handleSubmit}
      >
        {({ values, setFieldValue }) => (
          <Form className="form">
            <h3 style={{ marginTop: 0 }}>Add New Item</h3>

            {error && <div className="alert alert-error">{error}</div>}

            {loadingProducts ? (
              <p className="text-muted">Loading products...</p>
            ) : (
              <>
                <div className="form-group">
                  <label>Product *</label>
                  <Field
                    as="select"
                    name="ProductID"
                    onChange={(e: any) => {
                      const productId = e.target.value;
                      setFieldValue('ProductID', productId);

                      const selected = products.find(
                        (p) => p.ProductID === parseInt(productId),
                      );
                      if (selected) {
                        setFieldValue('ItemDescription', selected.ProductName);
                        if (selected.SalesRate) {
                          setFieldValue('ItemRate', selected.SalesRate.toString());
                        }
                      }
                    }}
                  >
                    <option value="">-- Select Product --</option>
                    {products.map((product) => (
                      <option key={product.ProductID} value={product.ProductID}>
                        {product.ProductName}
                      </option>
                    ))}
                  </Field>
                </div>

                {/* Product Details Preview */}
                {values.ProductID && (
                  <div className="product-details-preview">
                    <h4>Product Details to be Imported:</h4>
                    {products.find((p) => p.ProductID === parseInt(values.ProductID)) && (
                      <div className="details-grid">
                        <div><strong>Product Name:</strong> {products.find((p) => p.ProductID === parseInt(values.ProductID))?.ProductName}</div>
                        <div><strong>Packing:</strong> {products.find((p) => p.ProductID === parseInt(values.ProductID))?.Packing || '-'}</div>
                        <div><strong>Unit:</strong> {products.find((p) => p.ProductID === parseInt(values.ProductID))?.UnitOfMeasure || '-'}</div>
                        <div><strong>MRP:</strong> ₹{(products.find((p) => p.ProductID === parseInt(values.ProductID))?.MRP || 0).toFixed(2)}</div>
                        <div><strong>Sales Rate:</strong> ₹{(products.find((p) => p.ProductID === parseInt(values.ProductID))?.SalesRate || 0).toFixed(2)}</div>
                        <div><strong>GST:</strong> {(products.find((p) => p.ProductID === parseInt(values.ProductID))?.GSTTax || 0).toFixed(2)}%</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label>Quantity</label>
                    <Field
                      type="number"
                      name="ItemQuantity"
                      placeholder="1"
                      min="1"
                    />
                  </div>
                  <div className="form-group">
                    <label>Rate ₹</label>
                    <Field
                      type="number"
                      name="ItemRate"
                      placeholder="0.00"
                      step="0.01"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Include in Bill?</label>
                    <Field as="select" name="IsIncluded">
                      <option value="Y">Yes</option>
                      <option value="N">No (Optional)</option>
                    </Field>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onClose}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!values.ProductID}
                  >
                    Add Item
                  </button>
                </div>
              </>
            )}
          </Form>
        )}
      </Formik>
    </div>
  );
};

// Edit Item Form Component
interface EditItemFormProps {
  parameterId: bigint;
  item: ParameterItem;
  onClose: () => void;
  onUpdate: () => void;
  companyId: number;
  branchCode: number;
  userId: string;
}

const EditItemForm: React.FC<EditItemFormProps> = ({
  parameterId,
  item,
  onClose,
  onUpdate,
  companyId,
  branchCode,
  userId,
}) => {
  const [error, setError] = useState('');

  const handleSubmit = async (values: any) => {
    try {
      await axios.put(
        `/api/v1/companies/${companyId}/parameter-masters/${parameterId}/items/${item.ParameterItemID}?branchCode=${branchCode}&userId=${userId}`,
        {
          ItemDescription: values.ItemDescription,
          ItemQuantity: parseInt(values.ItemQuantity),
          ItemRate: parseFloat(values.ItemRate),
          IsIncluded: values.IsIncluded,
          DisplayOrder: parseInt(values.DisplayOrder) || 0,
        },
      );
      onUpdate();
    } catch (err) {
      setError('Failed to update item');
      console.error(err);
    }
  };

  return (
    <div className="add-item-form">
      <Formik
        initialValues={{
          ItemDescription: item.ItemDescription || '',
          ItemQuantity: item.ItemQuantity?.toString() || '1',
          ItemRate: item.ItemRate?.toString() || '0',
          IsIncluded: item.IsIncluded || 'Y',
          DisplayOrder: item.DisplayOrder?.toString() || '0',
        }}
        validationSchema={Yup.object().shape({
          ItemQuantity: Yup.number().min(1, 'Quantity must be at least 1').required('Quantity is required'),
          ItemRate: Yup.number().min(0, 'Rate must be positive').required('Rate is required'),
        })}
        onSubmit={handleSubmit}
      >
        {({ values }) => (
          <Form className="form">
            <h3 style={{ marginTop: 0 }}>Edit Item</h3>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label>Product</label>
              <input
                type="text"
                value={item.ProductName || item.ItemDescription || '-'}
                disabled
                style={{backgroundColor: '#f5f5f5', cursor: 'not-allowed'}}
              />
              <small className="text-muted">Product cannot be changed. Delete and add a new item to change the product.</small>
            </div>

            <div className="form-group">
              <label>Item Description</label>
              <Field
                type="text"
                name="ItemDescription"
                placeholder="Description"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Quantity *</label>
                <Field
                  type="number"
                  name="ItemQuantity"
                  placeholder="1"
                  min="1"
                />
                <ErrorMessage name="ItemQuantity" component="div" className="error-message" />
              </div>
              <div className="form-group">
                <label>Rate ₹ *</label>
                <Field
                  type="number"
                  name="ItemRate"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
                <ErrorMessage name="ItemRate" component="div" className="error-message" />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Include in Bill?</label>
                <Field as="select" name="IsIncluded">
                  <option value="Y">Yes</option>
                  <option value="N">No (Optional)</option>
                </Field>
              </div>
              <div className="form-group">
                <label>Display Order</label>
                <Field
                  type="number"
                  name="DisplayOrder"
                  placeholder="0"
                  min="0"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
              >
                Update Item
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default ParameterMasterPage;
