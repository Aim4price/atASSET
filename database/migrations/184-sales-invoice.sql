DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.account_documents')
      AND conname = 'account_documents_document_type_check' AND position('sales-invoice' in pg_get_constraintdef(oid)) = 0) THEN
    ALTER TABLE public.account_documents DROP CONSTRAINT account_documents_document_type_check;
    ALTER TABLE public.account_documents ADD CONSTRAINT account_documents_document_type_check
      CHECK (document_type IS NULL OR document_type IN (
        'licence-disc',
        'registration-certificate',
        'deregistration-certificate',
        'licence-application-proof',
        'roadworthy-certificate',
        'operating-permit',
        'insurance-policy',
        'insurance-schedule',
        'insurance-claim',
        'finance-agreement',
        'finance-statement',
        'settlement-letter',
        'sales-invoice',
        'invoice-proof-of-purchase',
        'ownership-certificate',
        'service-record',
        'inspection-report',
        'valuation-report',
        'warranty-certificate',
        'contract-agreement',
        'company-registration',
        'tax-document',
        'accounting-record',
        'other'
      )) NOT VALID;
    ALTER TABLE public.account_documents VALIDATE CONSTRAINT account_documents_document_type_check;
  END IF;
END $$;
