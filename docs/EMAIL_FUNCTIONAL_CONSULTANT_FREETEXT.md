# Email Draft: Free-text Medication Workflow Clarification

---

**To**: [Functional Consultant Name/Team]  
**From**: Mohamed Elsahar  
**Date**: January 25, 2026  
**Subject**: Free-text Medication Enhancement - Workflow Clarification Required

---

Dear [Consultant Name],

I hope this email finds you well.

As we proceed with the technical implementation of the **Free-text Medication Enhancement**, I need clarification on several critical workflow and functional aspects to ensure our backend development aligns with the expected business process and user experience.

## 1. Post-Creation Workflow & Pharmacy Visibility

**Question**: After a physician creates a free-text medication order and it's saved into the custom table (`ZISH_FREETEXT_MO`), what is the expected sequence of events?

**Specifically, I need to understand**:

- **How will the pharmacy team see these free-text orders?**
  - Will they appear in the standard pharmacy worklist?
  - Do we need to create a separate worklist/view for free-text orders?
  - Should free-text orders be integrated into existing pharmacy screens or require a new screen?
  
- **What is the review process for pharmacy?**
  - Will pharmacy be able to edit/modify the free-text order details (dosage, frequency, etc.)?
  - Do they need to validate or approve free-text orders before processing?
  - Should there be a status change from "Requested" to "Under Review" when pharmacy accesses it?

- **What happens during the pharmacy fulfillment process?**
  - Does the pharmacy team create the actual standard medication order from the free-text template?
  - Should the system support a "Convert to Standard Order" function?
  - Or do they simply fulfill the order as-is with the free-text instructions?

---

## 2. Order Reconciliation & Patient Record Management

**Question**: After the pharmacy team creates the actual/standard medication order, what should happen to the original free-text order in the patient's record?

**Options to consider**:

### Option A: Archive/Link Approach
- The original free-text order remains in the custom table with status changed to "Converted" or "Completed"
- A link/reference is created between the free-text order and the newly created standard order
- Both orders appear in patient history for audit purposes
- **Technical Implementation**: Add fields like `CONVERTED_FLAG`, `STANDARD_ORDER_ID` to `ZISH_FREETEXT_MO`

### Option B: Soft Delete Approach
- The original free-text order status is changed to "Fulfilled" or "Archived"
- It no longer appears in active orders but remains in the database
- Only the standard order appears in the patient's active medication list
- **Technical Implementation**: Filter free-text orders with status "Fulfilled" from active views

### Option C: Replace Approach
- The free-text order is deleted/marked as superseded
- Only the standard order remains in all views (active and historical)
- Free-text order is retained for compliance/audit only
- **Technical Implementation**: `SUPERSEDED_BY` field linking to the replacement order

**Please clarify your preference or if there's a different approach you have in mind.**

---

## 3. Order Management Functionality (Suspend/Discontinue)

**Question**: Should the current order management functions (Suspend, Discontinue, Edit, etc.) be available for free-text orders, or should they be disabled?

**Current Standard Order Functions**:
- Suspend Order
- Discontinue Order
- Edit Order
- Cancel Order
- Hold Order
- Modify Dosage/Frequency

**Clarification needed**:

### Scenario A: Full Functionality Enabled
- ✅ Physicians can suspend/discontinue free-text orders just like standard orders
- ✅ All order management functions remain available
- ✅ Free-text orders follow the same lifecycle as standard orders
- **Business Justification**: Treat free-text orders the same as any other medication order
- **Technical Impact**: Moderate - need to extend existing order management logic

### Scenario B: Limited Functionality
- ⚠️ Only "Cancel" and "Edit" allowed for free-text orders
- ⚠️ "Suspend" and "Discontinue" disabled (greyed out)
- **Business Justification**: Free-text orders are temporary/transitional until pharmacy converts them
- **Technical Impact**: Low - add conditional logic to disable buttons based on order type

### Scenario C: View-Only After Submission
- ❌ Once submitted, free-text orders cannot be modified by the physician
- ❌ Only pharmacy can edit or cancel free-text orders
- **Business Justification**: Prevent confusion once pharmacy starts processing
- **Technical Impact**: Low - disable all actions after status changes to "Submitted"

**Which scenario aligns with your functional requirements?**

---

## 4. Additional Considerations

To help finalize the technical design, please also clarify:

### a) **Order Status Lifecycle**
What statuses should a free-text order go through?

**Proposed Lifecycle**:
```
Requested → Under Review (Pharmacy) → Converted/Fulfilled → Archived
                                  ↘ Cancelled (if rejected)
```

Or do you have a different status flow in mind?

### b) **Notification & Alerts**
- Should pharmacy receive notifications when new free-text orders are created?
- Should physicians be notified when pharmacy converts/fulfills their free-text order?

### c) **Reporting Requirements**
- Do we need separate reports for free-text orders vs. standard orders?
- Should free-text orders appear in existing medication reconciliation reports?
- Are there any regulatory/compliance reporting requirements specific to free-text orders?

### d) **Data Retention**
- How long should free-text orders remain in the system after fulfillment?
- Are there specific audit/compliance requirements for retaining free-text order history?

---

## 5. Impact on Current Implementation

Based on your responses, I need to adjust the following technical components:

**If Full Lifecycle Required**:
- ✅ Custom table already designed with comprehensive status management
- ⚠️ Need to extend existing order management classes to support free-text orders
- ⚠️ UI changes to integrate free-text orders into existing workflows

**If Simplified Approach**:
- ✅ Can implement with minimal changes to existing order management
- ✅ Faster development timeline (2-3 days less)
- ⚠️ May need additional screens for pharmacy-specific free-text order handling

---

## 6. Timeline Dependency

Understanding these workflows will impact our implementation timeline:

| Scenario | Development Time | Risk Level |
|----------|------------------|------------|
| **Simple Flow** (free-text as temporary, no lifecycle mgmt) | 4-5 days | Low |
| **Standard Flow** (same as regular orders) | 6-8 days | Medium |
| **Complex Flow** (custom pharmacy workflow + conversions) | 10-12 days | High |

---

## Requested Action

Could you please:

1. **Schedule a 30-minute call** to walk through the intended workflow (or)
2. **Provide written responses** to the questions above (or)
3. **Share any existing process documentation** or SOPs for similar functionality

**Deadline for Feedback**: By **[Date - suggest 3 business days from now]** to keep the implementation on track.

---

## Next Steps After Clarification

Once I receive your feedback, I will:

1. ✅ Update the technical design document
2. ✅ Adjust the database schema if needed
3. ✅ Finalize the OData service endpoints
4. ✅ Update the implementation timeline
5. ✅ Share the updated design for your approval before proceeding with development

---

Thank you for your guidance on this. Your input is crucial to ensuring we build a solution that meets both clinical and operational needs.

Please let me know if you need any additional technical information or have questions about the implementation options.

Best regards,  
**Mohamed Elsahar**  
Backend Developer  
[Your Contact Information]

---

## Attachments (Optional)

For your reference, I've attached:
- `FREETEXT_CUSTOM_TABLE_IMPLEMENTATION.md` - Current technical design
- `FREETEXT_BACKEND_IMPLEMENTATION_PLAN.md` - Detailed implementation plan

---

**P.S.**: I'm available for a quick call if you prefer to discuss this synchronously. Please let me know your availability.
