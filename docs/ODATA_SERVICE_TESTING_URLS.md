# OData Service Testing URLs - ZORDERSET_ENTRY_SRV

## Document Overview

**Service Name**: `ZORDERSET_ENTRY_SRV`  
**Service Type**: OData V2.0  
**Testing Tools**: `/IWFND/GW_CLIENT`, Postman, Browser  
**Last Updated**: January 2026

---

## Base Service URL

### Development System
```
https://[hostname]:[port]/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/
```

### Example Base URLs
```
https://sap-dev.hospital.com:8000/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/
https://sap-qa.hospital.com:8000/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/
https://sap-prod.hospital.com:8000/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/
```

### Service Metadata (Always test this first!)
```
GET https://[hostname]:[port]/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata
```

---

## Table of Contents

1. [Service Document & Metadata](#service-document--metadata)
2. [Patient Information](#patient-information)
3. [Order Set Catalog](#order-set-catalog)
4. [Standing Orders](#standing-orders)
5. [Doctor Orders](#doctor-orders)
6. [Review Orders](#review-orders)
7. [Medical Orders](#medical-orders)
8. [Drug Information](#drug-information)
9. [Order History](#order-history)
10. [Help Value Sets (Search)](#help-value-sets-search)
11. [Function Imports](#function-imports)
12. [Media Resources (PDF & Images)](#media-resources-pdf--images)
13. [Advanced Queries](#advanced-queries)
14. [Batch Requests](#batch-requests)

---

## Service Document & Metadata

### 1. Service Document
**Description**: List all available entity sets  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/
```

**Response**: XML with list of collections

---

### 2. Service Metadata
**Description**: Complete service definition  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata
```

**Response**: EDMX with entity types, properties, associations

---

## Patient Information

### 1. Get Patient Information
**Entity Set**: `PatientInfoSet`  
**Method**: GET  
**DPC_EXT Method**: `PATIENTINFOSET_GET_ENTITY`

#### Basic Patient Info
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')
```

#### With Specific Fields Only ($select)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')?$select=Patnr,Name,Gbdat,Sex,Weight,Height
```

#### Response Example (JSON Format)
```json
{
  "d": {
    "Patnr": "0000001234",
    "Name": "SMITH, JOHN",
    "Gbdat": "/Date(946684800000)/",
    "Sex": "M",
    "Weight": "75.5",
    "Height": "175.0",
    "Bmi": "24.65",
    "Bsa": "1.89",
    "CurrentRoom": "IC-101",
    "CurrentBed": "BED-01"
  }
}
```

---

### 2. Get Patient Photo
**Entity Set**: `PatientInfoSet`  
**Method**: GET (Media Resource)  
**DPC_EXT Method**: `GET_STREAM`

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')/$value
```

**Response**: Binary image data (JPEG/PNG)

---

## Order Set Catalog

### 1. Search Order Sets
**Entity Set**: `OrderSetHeaderSet`  
**Method**: GET  
**DPC_EXT Method**: `ORDERSETHEADERSE_GET_ENTITYSET`

#### Basic Search
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet
```

#### Search with Filters
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet?$filter=TreatOU eq 'OU001' and DeptOU eq 'OU002'
```

#### Search with Free Text (Fuzzy Search)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet?search=cardiac
```

#### Combined Filter and Search
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet?$filter=TreatOU eq 'OU001'&search=cardiac&$top=20
```

---

### 2. Get Order Set with Details (Expanded)
**Entity Set**: `OrderSetHeaderSet`  
**Method**: GET (Expanded)  
**DPC_EXT Method**: `GET_EXPANDED_ENTITY`

#### Get Order Set with All Items
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet(OrdersetId='OS001',OrdersetVersion='001')?$expand=MedicalOrderSet,ClinicalOrderSet,PhysicianOrderSet,InfusionItemSet
```

#### With Patient Context (for calculations)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet(OrdersetId='OS001',OrdersetVersion='001')?$expand=MedicalOrderSet,ClinicalOrderSet,PhysicianOrderSet&PATNR=0000001234&ORGFA=OU002&ORGPF=OU001&FALNR=0000056789&LFDBEW=0001
```

#### Response Example
```json
{
  "d": {
    "OrdersetId": "OS001",
    "OrdersetVersion": "001",
    "OrdersetName": "Cardiac Post-Op Protocol",
    "OrdersetStatus": "ACTIVE",
    "MedicalOrderSet": {
      "results": [
        {
          "Drugid": "0000000001",
          "Drugname": "Aspirin",
          "Dose": "100",
          "DoseUnit": "MG",
          "Route": "PO",
          "Frequency": "QD"
        }
      ]
    },
    "ClinicalOrderSet": {
      "results": [
        {
          "ServiceCode": "ECG001",
          "ServiceText": "12-Lead ECG",
          "NoDay": "1"
        }
      ]
    }
  }
}
```

---

## Standing Orders

### 1. Create Standing Order (Preview Mode)
**Entity Set**: `StdOrdHeaderSet`  
**Method**: POST (Deep Entity)  
**DPC_EXT Method**: `CREATE_DEEP_ENTITY`

#### Preview PDF Before Submission
```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/StdOrdHeaderSet
Content-Type: application/json

{
  "Dmode": "PREVIEW",
  "Patnr": "0000001234",
  "Falnr": "0000056789",
  "Lfdbew": "0001",
  "OrdersetId": "OS001",
  "OrdersetVersion": "001",
  "Orgfa": "OU002",
  "Orgpf": "OU001",
  "PhysicianId": "DOC001",
  "StdOrdMOSet": [
    {
      "Drugid": "0000000001",
      "Dose": "100",
      "DoseUnit": "MG",
      "Route": "PO",
      "Frequency": "QD",
      "Duration": "7",
      "DurationUnit": "DAY"
    }
  ],
  "StdOrdCOSet": [
    {
      "ServiceCode": "ECG001",
      "ServiceText": "12-Lead ECG",
      "NoDay": "1"
    }
  ],
  "StdOrdPOSet": [
    {
      "OrderText": "Monitor vital signs Q4H"
    }
  ]
}
```

**Response**: PDF as Base64 string

---

### 2. Create Standing Order (Submit)
**Entity Set**: `StdOrdHeaderSet`  
**Method**: POST (Deep Entity)

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/StdOrdHeaderSet
Content-Type: application/json

{
  "Dmode": "CREATE",
  "Patnr": "0000001234",
  "Falnr": "0000056789",
  "Lfdbew": "0001",
  "OrdersetId": "OS001",
  "OrdersetVersion": "001",
  "Orgfa": "OU002",
  "Orgpf": "OU001",
  "PhysicianId": "DOC001",
  "StdOrdMOSet": [
    {
      "Drugid": "0000000001",
      "Dose": "100",
      "DoseUnit": "MG",
      "Route": "PO",
      "Frequency": "QD",
      "Duration": "7",
      "DurationUnit": "DAY"
    }
  ]
}
```

**Response**: Created order ID

---

### 3. Get Standing Order List
**Entity Set**: `StdOrdListSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/StdOrdListSet?$filter=Patnr eq '0000001234' and Falnr eq '0000056789'
```

---

### 4. Cancel Standing Order
**Entity Set**: `StdOrdHeaderSet`  
**Method**: DELETE

```
DELETE /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/StdOrdHeaderSet(StdordId='STD001')
```

---

## Doctor Orders

### 1. Create Doctor Order (Preview)
**Entity Set**: `DoctorOrdHeaderSet`  
**Method**: POST (Deep Entity)  
**DPC_EXT Method**: `CREATE_DEEP_ENTITY`

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet
Content-Type: application/json

{
  "Dmode": "PREVIEW",
  "Patnr": "0000001234",
  "Falnr": "0000056789",
  "Lfdbew": "0001",
  "Orgfa": "OU002",
  "Orgpf": "OU001",
  "PhysicianId": "DOC001",
  "DoctorOrdMOSet": [
    {
      "Drugid": "0000000001",
      "Dose": "500",
      "DoseUnit": "MG",
      "Route": "IV",
      "Frequency": "Q6H",
      "StatFlag": "",
      "Motypid": "70"
    }
  ],
  "DoctorOrdCOSet": [
    {
      "ServiceCode": "LAB001",
      "ServiceText": "CBC",
      "NoDay": "1"
    }
  ],
  "DoctorOrdPOSet": [
    {
      "OrderText": "NPO after midnight"
    }
  ]
}
```

---

### 2. Create Doctor Order (Submit)
**Entity Set**: `DoctorOrdHeaderSet`  
**Method**: POST (Deep Entity)

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet
Content-Type: application/json

{
  "Dmode": "CREATE",
  "Patnr": "0000001234",
  "Falnr": "0000056789",
  "Lfdbew": "0001",
  "Orgfa": "OU002",
  "Orgpf": "OU001",
  "PhysicianId": "DOC001",
  "DoctorOrdMOSet": [
    {
      "Drugid": "0000000001",
      "Dose": "500",
      "DoseUnit": "MG",
      "Route": "IV",
      "Frequency": "Q6H"
    }
  ]
}
```

**Response**: Created order ID

---

### 3. Get Doctor Order with Details
**Entity Set**: `DoctorOrdHeaderSet`  
**Method**: GET (Expanded)  
**DPC_EXT Method**: `GET_EXPANDED_ENTITY`

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet(DocordId='DOC001',Einri='SIPH')?$expand=DoctorOrdMOSet,DoctorOrdCOSet,DoctorOrdPOSet
```

---

### 4. Get Doctor Order List
**Entity Set**: `DoctorOrdListSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdListSet?$filter=Patnr eq '0000001234' and Falnr eq '0000056789'
```

---

## Review Orders

### 1. Create Review Order
**Entity Set**: `RevOrderHeaderSet`  
**Method**: POST (Deep Entity)

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/RevOrderHeaderSet
Content-Type: application/json

{
  "Dmode": "CREATE",
  "Patnr": "0000001234",
  "Falnr": "0000056789",
  "ReviewType": "MEDICATION_REVIEW",
  "PhysicianId": "DOC001",
  "RevOrderMOSet": [
    {
      "Drugid": "0000000001",
      "Action": "CONTINUE",
      "Dose": "100",
      "DoseUnit": "MG"
    }
  ]
}
```

---

### 2. Get Review Order with Items
**Entity Set**: `RevOrderHeaderSet`  
**Method**: GET (Expanded)

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/RevOrderHeaderSet(RevordId='REV001')?$expand=RevOrderMOSet,RevOrderCOSet
```

---

## Medical Orders

### 1. Calculate Medical Order with Infusion
**Entity Set**: `MedicalOrderSet`  
**Method**: POST (Deep Entity)  
**DPC_EXT Method**: `CREATE_DEEP_ENTITY`

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MedicalOrderSet
Content-Type: application/json

{
  "Drugid": "0000000001",
  "Dose": "500",
  "DoseUnit": "MG",
  "Motypid": "70",
  "Patnr": "0000001234",
  "Orgfa": "OU002",
  "Orgpf": "OU001",
  "InfusionItemSet": [
    {
      "Drugid": "0000000002",
      "Recquan": "100",
      "Recquanu": "ML"
    },
    {
      "Drugid": "0000000003",
      "Recquan": "500",
      "Recquanu": "ML"
    }
  ]
}
```

**Response**: Calculated dosage, flow rate, duration

---

### 2. Get Medical Order Template
**Entity Set**: `MedicalOrderSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MedicalOrderSet?$filter=Drugid eq '0000000001' and Patnr eq '0000001234'
```

---

## Drug Information

### 1. Get Drug Info with All Details
**Entity Set**: `DrugInfoSet`  
**Method**: GET (Expanded)  
**DPC_EXT Method**: `GET_EXPANDED_ENTITY`

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DrugInfoSet(Drugid='0000000001')?$expand=DosageUnitSet,InfusionDoseUnitSet,InfusionItemSet,StdOrdMOSet&PATNR=0000001234&ORGFA=OU002&ORGPF=OU001
```

---

### 2. Get Drug Info for Template
**Entity Set**: `DrugInfoSet`  
**Method**: GET (with template parameters)

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DrugInfoSet(Drugid='0000000001')?$expand=InfusionItemSet,StdOrdMOSet&TPGID=TPG001&TPID=TP001&PURPOSE=1&PATNR=0000001234
```

---

### 3. Get Basic Drug Info Only
**Entity Set**: `DrugInfoSet`  
**Method**: GET (with $select)

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DrugInfoSet(Drugid='0000000001')?$select=Drugid,Drugname,GenericName,DrugClass,ActiveFlag
```

---

## Order History

### 1. Get All Orders for Patient
**Entity Set**: `OrderListSet`  
**Method**: GET  
**DPC_EXT Method**: `ORDERLISTSET_GET_ENTITYSET`

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and Falnr eq '0000056789'
```

---

### 2. Get Orders by Type
**Entity Set**: `OrderListSet`  
**Method**: GET

#### Medical Orders Only
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and OrderType eq 'MO'
```

#### Clinical Orders Only
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and OrderType eq 'CO'
```

#### Physician Orders Only
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and OrderType eq 'PO'
```

---

### 3. Get Active Orders Only
**Entity Set**: `OrderListSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and Status eq 'ACTIVE'
```

---

### 4. Cancel Order
**Entity Set**: `OrderListSet`  
**Method**: DELETE  
**DPC_EXT Method**: `ORDERLISTSET_DELETE_ENTITY`

```
DELETE /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet(OrderId='ORD001',OrderType='MO')
```

---

## Help Value Sets (Search)

### 1. Search Medications
**Entity Set**: `MOHelpDrugNameSet`  
**Method**: GET  
**DPC_EXT Method**: `MOHELPDRUGNAMESE_GET_ENTITYSET`

#### Basic Drug Search
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpDrugNameSet?search=aspirin
```

#### Drug Search with Filters
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpDrugNameSet?$filter=InfusionFlag eq 'X' and DeptOU eq 'OU002' and TreatOU eq 'OU001'&search=insulin
```

#### Search by Purpose (Standing Order vs Doctor Order)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpDrugNameSet?$filter=Purpose eq '1'&search=antibiotic
```

**Purpose Values**:
- `1` = Standing Order
- `2` = Doctor Order
- `3` = Review Order

---

### 2. Search Clinical Orders
**Entity Set**: `ClinicalOrderHelpSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/ClinicalOrderHelpSet?search=ecg
```

#### With Department Filter
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/ClinicalOrderHelpSet?$filter=Orgfa eq 'OU002'&search=laboratory
```

---

### 3. Search Physician Orders
**Entity Set**: `POHelpNameSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/POHelpNameSet?search=vital signs
```

---

### 4. Search Physicians
**Entity Set**: `PhysicianHelpVMASet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PhysicianHelpVMASet?search=smith
```

#### Search by VMA (Physician ID)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PhysicianHelpVMASet?$filter=Vma eq 'DOC001'
```

---

### 5. Get Administration Routes
**Entity Set**: `MOHelpRouteSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpRouteSet
```

#### Filter by Drug Type
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpRouteSet?$filter=InfusionFlag eq 'X'
```

---

### 6. Get Frequency Cycles
**Entity Set**: `MOHelpCycleSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpCycleSet
```

---

### 7. Get Order Types
**Entity Set**: `MOHelpOrderTypeSet`  
**Method**: GET

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpOrderTypeSet
```

#### Filter by Department
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpOrderTypeSet?$filter=Orgfa eq 'OU002'
```

---

## Function Imports

### 1. Check Clinical Order Duplicate
**Function Import**: `CheckCODuplicate`  
**Method**: POST  
**DPC_EXT Method**: `EXECUTE_ACTION`

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/CheckCODuplicate?PatientNo='0000001234'&CaseNo='0000056789'&ServiceCode='ECG001'&ServiceText='12-Lead%20ECG'&NoDay='1'
```

**Alternative (POST with body)**:
```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/CheckCODuplicate
Content-Type: application/json

{
  "PatientNo": "0000001234",
  "CaseNo": "0000056789",
  "ServiceCode": "ECG001",
  "ServiceText": "12-Lead ECG",
  "NoDay": "1"
}
```

**Response Example**:
```json
{
  "d": {
    "CheckCODuplicate": {
      "IsDuplicate": true,
      "Message": "Duplicate clinical order found for ECG001",
      "ExistingOrderId": "CO12345"
    }
  }
}
```

---

### 2. Calculate Medical Order
**Function Import**: `MOCalculate`  
**Method**: POST

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOCalculate
Content-Type: application/json

{
  "Drugid": "0000000001",
  "Dose": "500",
  "DoseUnit": "MG",
  "Duration": "7",
  "DurationUnit": "DAY",
  "Frequency": "Q6H",
  "Patnr": "0000001234"
}
```

**Response**: Calculated MO with final dosage, total quantity, pricing

---

### 3. Set Allergy Flag to Patient
**Function Import**: `SetAllergyFlagToPatient`  
**Method**: POST

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/SetAllergyFlagToPatient?Patnr='0000001234'&State_total='X'
```

**State_total values**:
- `X` = Has allergies
- ` ` = No allergies

---

## Media Resources (PDF & Images)

### 1. Get Patient Photo
**Entity Set**: `PatientInfoSet`  
**Method**: GET (Media)  
**DPC_EXT Method**: `GET_STREAM`

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')/$value
```

**Response**: Binary image (JPEG/PNG)

**Usage in HTML**:
```html
<img src="/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')/$value" />
```

---

### 2. Get Standing Order PDF
**Entity Set**: `OrdSetPDFSet`  
**Method**: GET (Media)

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrdSetPDFSet(StdordId='STD001')/$value
```

**Response**: PDF document

**Open in Browser**:
```javascript
window.open('/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrdSetPDFSet(StdordId=\'STD001\')/$value', '_blank');
```

---

### 3. Get Doctor Order PDF
**Entity Set**: `OrderPDFSet`  
**Method**: GET (Media)

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderPDFSet(OrderId='DOC001',OrderFormtyp='DOC')/$value
```

**Order Form Types**:
- `DOC` = Doctor Order Form
- `NURSE` = Nurse View
- `PHARMACY` = Pharmacy View

---

### 4. Get Physician Photo
**Entity Set**: `PhysicianListSet`  
**Method**: GET (Media)

```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PhysicianListSet(Vma='DOC001')/$value
```

---

## Advanced Queries

### 1. Pagination
**Description**: Retrieve large datasets in chunks

#### Get First 20 Records
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$top=20
```

#### Skip First 20, Get Next 20
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$skip=20&$top=20
```

#### Count Total Records
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet/$count
```

#### With Inline Count
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$inlinecount=allpages&$top=20
```

---

### 2. Sorting
**Description**: Order results by specific fields

#### Sort by Date (Ascending)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$orderby=OrderDate asc
```

#### Sort by Date (Descending)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$orderby=OrderDate desc
```

#### Multiple Sort Fields
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$orderby=OrderDate desc,OrderId asc
```

---

### 3. Filtering with Complex Conditions

#### AND Condition
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and Status eq 'ACTIVE' and OrderType eq 'MO'
```

#### OR Condition
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Status eq 'ACTIVE' or Status eq 'PENDING'
```

#### Greater Than / Less Than
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=OrderDate ge datetime'2026-01-01T00:00:00' and OrderDate le datetime'2026-01-31T23:59:59'
```

#### Contains (substringof)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpDrugNameSet?$filter=substringof('aspirin', Drugname)
```

#### Starts With
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpDrugNameSet?$filter=startswith(Drugname, 'Asp')
```

---

### 4. Field Selection ($select)
**Description**: Return only specific fields

#### Select Specific Fields
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$select=OrderId,OrderType,OrderDate,Status
```

#### Combine with Filter and Sort
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234'&$select=OrderId,OrderDate&$orderby=OrderDate desc
```

---

### 5. Expand Navigation Properties

#### Single Level Expand
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet(DocordId='DOC001',Einri='SIPH')?$expand=DoctorOrdMOSet
```

#### Multiple Expands
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet(DocordId='DOC001',Einri='SIPH')?$expand=DoctorOrdMOSet,DoctorOrdCOSet,DoctorOrdPOSet
```

#### Nested Expand (if supported)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet(OrdersetId='OS001',OrdersetVersion='001')?$expand=MedicalOrderSet/InfusionItemSet
```

---

### 6. Format Options

#### JSON Format (Default)
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')?$format=json
```

#### XML Format
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')?$format=xml
```

---

## Batch Requests

### Batch Request Structure
**Description**: Multiple operations in single HTTP request  
**Method**: POST  
**Content-Type**: `multipart/mixed; boundary=batch`

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$batch
Content-Type: multipart/mixed; boundary=batch_123

--batch_123
Content-Type: application/http
Content-Transfer-Encoding: binary

GET PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001') HTTP/1.1


--batch_123
Content-Type: application/http
Content-Transfer-Encoding: binary

GET OrderListSet?$filter=Patnr eq '0000001234' HTTP/1.1


--batch_123
Content-Type: application/http
Content-Transfer-Encoding: binary

GET DrugInfoSet(Drugid='0000000001') HTTP/1.1


--batch_123--
```

---

### Changeset (Transactional Batch)
**Description**: Multiple CREATE/UPDATE/DELETE in single transaction

```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$batch
Content-Type: multipart/mixed; boundary=batch_123

--batch_123
Content-Type: multipart/mixed; boundary=changeset_456

--changeset_456
Content-Type: application/http
Content-Transfer-Encoding: binary

POST MedicalOrderSet HTTP/1.1
Content-Type: application/json

{
  "Drugid": "0000000001",
  "Dose": "500",
  "DoseUnit": "MG"
}

--changeset_456
Content-Type: application/http
Content-Transfer-Encoding: binary

POST ClinicalOrderSet HTTP/1.1
Content-Type: application/json

{
  "ServiceCode": "ECG001",
  "ServiceText": "12-Lead ECG"
}

--changeset_456--

--batch_123--
```

**Note**: All operations in changeset succeed or fail together (transaction).

---

## Testing in /IWFND/GW_CLIENT

### Step-by-Step Testing Guide

#### 1. Open Gateway Client
```
Transaction: /IWFND/GW_CLIENT
```

#### 2. Enter Service Details
```
Service Name: ZORDERSET_ENTRY_SRV
System Alias: LOCAL (or your alias)
```

#### 3. HTTP Method Selection
- GET = Read
- POST = Create
- PUT = Update
- DELETE = Delete

#### 4. Request URI (Example)
```
/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')
```

#### 5. Request Headers (if needed)
```
Accept: application/json
Content-Type: application/json
```

#### 6. Request Body (for POST)
```json
{
  "Dmode": "CREATE",
  "Patnr": "0000001234",
  "Falnr": "0000056789"
}
```

#### 7. Execute
- Click "Execute" button
- View response in bottom panel
- Check HTTP status code (200 = OK, 201 = Created, etc.)

---

## Testing with Postman

### 1. Setup Environment

#### Create Environment Variables
```
Variable Name: baseUrl
Value: https://sap-dev.hospital.com:8000

Variable Name: servicePath
Value: /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV
```

---

### 2. Basic Authentication

#### Configure Auth
```
Type: Basic Auth
Username: [Your SAP User]
Password: [Your Password]
```

---

### 3. Request Example (GET)

```
Method: GET
URL: {{baseUrl}}{{servicePath}}/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')

Headers:
  Accept: application/json
  Content-Type: application/json
```

---

### 4. Request Example (POST)

```
Method: POST
URL: {{baseUrl}}{{servicePath}}/DoctorOrdHeaderSet

Headers:
  Accept: application/json
  Content-Type: application/json
  x-csrf-token: {{csrfToken}}

Body (raw JSON):
{
  "Dmode": "CREATE",
  "Patnr": "0000001234",
  "Falnr": "0000056789",
  "PhysicianId": "DOC001",
  "DoctorOrdMOSet": [
    {
      "Drugid": "0000000001",
      "Dose": "500",
      "DoseUnit": "MG"
    }
  ]
}
```

---

### 5. Getting CSRF Token

**Step 1**: Create GET request for token
```
Method: GET
URL: {{baseUrl}}{{servicePath}}/
Headers:
  x-csrf-token: fetch
```

**Step 2**: Extract from response header
```javascript
// In Tests tab
pm.environment.set("csrfToken", pm.response.headers.get("x-csrf-token"));
```

**Step 3**: Use in subsequent POST/PUT/DELETE requests

---

## Common Test Scenarios

### Scenario 1: Patient Order Entry Workflow

#### Step 1: Get Patient Info
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Patnr='0000001234',Einri='SIPH',Falnr='0000056789',Lfdbew='0001')
```

#### Step 2: Search Order Sets
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet?$filter=TreatOU eq 'OU001'&search=cardiac
```

#### Step 3: Get Order Set Details
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderSetHeaderSet(OrdersetId='OS001',OrdersetVersion='001')?$expand=MedicalOrderSet,ClinicalOrderSet&PATNR=0000001234
```

#### Step 4: Submit Doctor Order
```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet
(with body containing selected orders)
```

#### Step 5: Verify Order Created
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234'&$orderby=OrderDate desc&$top=1
```

---

### Scenario 2: Drug Search and Info

#### Step 1: Search Drug
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MOHelpDrugNameSet?search=insulin&$top=10
```

#### Step 2: Get Drug Details
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DrugInfoSet(Drugid='0000000001')?$expand=DosageUnitSet,InfusionDoseUnitSet
```

#### Step 3: Calculate MO
```
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MedicalOrderSet
(with drug, dose, patient info)
```

---

### Scenario 3: Order Review

#### Step 1: Get Patient Orders
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$filter=Patnr eq '0000001234' and Status eq 'ACTIVE'
```

#### Step 2: Get Order Details
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet(DocordId='DOC001',Einri='SIPH')?$expand=DoctorOrdMOSet,DoctorOrdCOSet
```

#### Step 3: Get Order PDF
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderPDFSet(OrderId='DOC001',OrderFormtyp='DOC')/$value
```

---

## Error Handling

### Common HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | OK | Successful GET |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid input data |
| 401 | Unauthorized | Authentication failed |
| 403 | Forbidden | No authorization |
| 404 | Not Found | Entity doesn't exist |
| 500 | Internal Server Error | Backend error |

---

### Error Response Example

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": {
      "lang": "en",
      "value": "Patient not found: 0000001234"
    },
    "innererror": {
      "application": {
        "component_id": "ZMED_PH",
        "service_namespace": "/SAP/",
        "service_id": "ZORDERSET_ENTRY_SRV",
        "service_version": "0001"
      },
      "transactionid": "5F3D2E1C0A0B0C0D",
      "timestamp": "20260120120000.0000000",
      "Error_Resolution": {
        "SAP_Transaction": "Check patient number in NPAT table",
        "SAP_Note": "Use SE16N to verify patient data"
      },
      "errordetails": [
        {
          "code": "001",
          "message": "Patient 0000001234 not found in NPAT",
          "propertyref": "Patnr",
          "severity": "error"
        }
      ]
    }
  }
}
```

---

## Performance Testing URLs

### 1. Test with Minimal Fields
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$select=OrderId,OrderType&$top=100
```

### 2. Test Pagination Performance
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/OrderListSet?$skip=0&$top=50
```

### 3. Test Deep Expand Performance
```
GET /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/DoctorOrdHeaderSet(DocordId='DOC001',Einri='SIPH')?$expand=DoctorOrdMOSet,DoctorOrdCOSet,DoctorOrdPOSet
```

**Tip**: Use ST05 transaction in SAP to trace SQL during tests.

---

## Security Notes

### 1. Authentication Required
All requests require valid SAP credentials (Basic Auth or OAuth).

### 2. CSRF Token Required for Modifications
POST, PUT, DELETE require x-csrf-token header:
```
GET with header: x-csrf-token: fetch
Use returned token in subsequent requests
```

### 3. Authorization Checks
- User must have appropriate roles (PFCG)
- Custom auth objects: Z_ORD_TYPE, Z_ORD_OU, Z_ORD_ACTION
- Use SU53 to check authorization failures

---

## Quick Reference Table

### Most Common Test URLs

| Operation | URL Pattern | Example |
|-----------|-------------|---------|
| Get Metadata | `/$metadata` | `/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata` |
| Get Patient | `/PatientInfoSet(...)` | `/PatientInfoSet(Patnr='0000001234',...)` |
| Search Drugs | `/MOHelpDrugNameSet?search=...` | `/MOHelpDrugNameSet?search=aspirin` |
| Get Order Set | `/OrderSetHeaderSet(...)?$expand=...` | `/OrderSetHeaderSet(...)?$expand=MedicalOrderSet` |
| Create Order | `POST /DoctorOrdHeaderSet` | With JSON body |
| Get Orders | `/OrderListSet?$filter=...` | `/OrderListSet?$filter=Patnr eq '...'` |
| Check Duplicate | `POST /CheckCODuplicate?...` | `/CheckCODuplicate?PatientNo='...'` |
| Get PDF | `/OrderPDFSet(...)/$value` | `/OrderPDFSet(OrderId='...')/$value` |

---

## Troubleshooting Guide

### Issue 1: 401 Unauthorized
**Cause**: Invalid credentials  
**Solution**: Check username/password, verify user is not locked (SU01)

### Issue 2: 403 Forbidden
**Cause**: Missing authorization  
**Solution**: Check with SU53, request role via PFCG

### Issue 3: 404 Not Found
**Cause**: Service not activated or wrong URL  
**Solution**: Check /IWFND/MAINT_SERVICE, verify service is registered

### Issue 4: 500 Internal Server Error
**Cause**: Backend error in ABAP  
**Solution**: Check /IWFND/ERROR_LOG, ST22 for dumps

### Issue 5: Empty Response
**Cause**: Filter criteria not met or no data  
**Solution**: Verify data exists in tables (SE16N), check filter syntax

---

## Best Practices

1. **Always test $metadata first** to verify service is accessible
2. **Use $format=json** for easier reading in browsers
3. **Start with simple GET** before complex POST operations
4. **Test with $select** to reduce payload size
5. **Use $top and $skip** for large datasets
6. **Get CSRF token** before any modification operations
7. **Check /IWFND/ERROR_LOG** for detailed error messages
8. **Use ST05** to trace performance issues
9. **Test in /IWFND/GW_CLIENT** before Postman for ABAP debugging

---

## Additional Resources

### SAP Transactions for Testing
- `/IWFND/GW_CLIENT` - Gateway test tool
- `/IWFND/ERROR_LOG` - Error log
- `ST22` - Dump analysis
- `SE16N` - Verify data in tables

### OData Documentation
- OData V2.0 Specification: http://www.odata.org/documentation/odata-version-2-0/
- SAP Gateway Documentation: https://help.sap.com/

---

**Document Version**: 1.0  
**Last Updated**: January 2026  
**Maintained By**: Development Team  
**Next Review**: When service is updated

---

**End of Service Testing URLs Guide**
