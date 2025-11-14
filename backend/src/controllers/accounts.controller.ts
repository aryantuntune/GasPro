import { Request, Response, NextFunction } from 'express'
import prisma from '../config/prisma'

// Helper function to check if a group is in a hierarchy (outside class to avoid 'this' issues)
function isInGroupHierarchy(
  groupCode: number,
  targetGroupCode: number,
  allGroups: any[],
  visited = new Set<number>(),
  accountName = ''
): boolean {
    // Convert to numbers to ensure type safety
    const gc = Number(groupCode)
    const tgc = Number(targetGroupCode)

    console.log(`  [${accountName}] Checking group ${gc} against target ${tgc}`)

    // Prevent infinite loops
    if (visited.has(gc)) {
      console.log(`  [${accountName}] Already visited group ${gc} - circular reference detected`)
      return false
    }
    visited.add(gc)

    // Null/undefined check
    if (!gc || gc === null || isNaN(gc)) {
      console.log(`  [${accountName}] Invalid group code: ${gc}`)
      return false
    }

    // Direct match
    if (gc === tgc) {
      console.log(`  [${accountName}] ✓ MATCH! Group ${gc} === ${tgc}`)
      return true
    }

    // Find the current group (ensure comparison uses numbers)
    const currentGroup = allGroups.find(g => Number(g.AcGrCode) === gc)

    // No parent or invalid group
    if (!currentGroup) {
      console.log(`  [${accountName}] Group ${gc} not found in allGroups`)
      return false
    }

    if (!currentGroup.ParAcGrCode || currentGroup.ParAcGrCode === null) {
      console.log(`  [${accountName}] Group ${gc} (${currentGroup.AcGrName}) has no parent - stopping`)
      return false
    }

    console.log(`  [${accountName}] Group ${gc} (${currentGroup.AcGrName}) has parent ${currentGroup.ParAcGrCode}`)

    // Check parent recursively with visited set
    return isInGroupHierarchy(Number(currentGroup.ParAcGrCode), tgc, allGroups, visited, accountName)
}

export class AccountsController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user

      // Fetch all account groups to determine hierarchy
      const allGroups = await prisma.account_MAST_AccountGroups.findMany({
        select: {
          AcGrCode: true,
          AcGrName: true,
          ParAcGrCode: true
        }
      })

      const accounts = await prisma.account_MAST_Accounts.findMany({
        where: {
          CompanyCode: companyCode,
          BranchCode: branchCode,
          ActiveFlag: 'Y' // Only active accounts
        },
        select: {
          AccCode: true,
          AccName: true,
          AcGrCode: true // Include group code for filtering
        },
        orderBy: {
          AccName: 'asc'
        }
      })

      // Log groups for debugging
      console.log('Total groups found:', allGroups.length)
      const group401 = allGroups.find(g => g.AcGrCode === 401)
      const group301 = allGroups.find(g => g.AcGrCode === 301)
      console.log('Group 401 exists:', !!group401, group401)
      console.log('Group 301 exists:', !!group301, group301)

      // Convert BigInt to regular numbers and determine hierarchy
      const formattedAccounts = accounts.map((account) => {
        try {
          // Ensure groupCode is a number, not BigInt or null
          const groupCode = account.AcGrCode ? Number(account.AcGrCode) : 0
          const accountName = account.AccName || 'Unknown'

          console.log(`\n--- Processing Account: ${account.AccCode} - ${accountName} (Group: ${groupCode}) ---`)

          // Check if account belongs to Purchase hierarchy (Group 401)
          console.log(`Checking if in Purchase hierarchy (401):`)
          const isPurchaseAccount = groupCode > 0 && isInGroupHierarchy(groupCode, 401, allGroups, new Set(), accountName)

          // Check if account belongs to Sales hierarchy (Group 301)
          console.log(`Checking if in Sales hierarchy (301):`)
          const isSalesAccount = groupCode > 0 && isInGroupHierarchy(groupCode, 301, allGroups, new Set(), accountName)

          const result = {
            AccCode: Number(account.AccCode),
            AccName: account.AccName,
            GroupCode: groupCode,
            IsPurchaseAccount: isPurchaseAccount,
            IsSalesAccount: isSalesAccount
          }

          // Log final result
          console.log(`RESULT: ${accountName} - Purchase=${isPurchaseAccount}, Sales=${isSalesAccount}\n`)

          return result
        } catch (error) {
          console.error(`Error processing account ${account.AccCode}:`, error)
          // Return account without hierarchy flags on error
          return {
            AccCode: Number(account.AccCode),
            AccName: account.AccName,
            GroupCode: account.AcGrCode,
            IsPurchaseAccount: false,
            IsSalesAccount: false
          }
        }
      })

      const purchaseCount = formattedAccounts.filter(a => a.IsPurchaseAccount).length
      const salesCount = formattedAccounts.filter(a => a.IsSalesAccount).length
      console.log(`Total accounts: ${formattedAccounts.length}, Purchase: ${purchaseCount}, Sales: ${salesCount}`)

      res.status(200).json({ success: true, data: formattedAccounts })
    } catch (err) {
      console.error('Error in accounts list:', err)
      next(err)
    }
  }
}