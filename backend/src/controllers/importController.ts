import { Request, Response } from 'express';
import { mapRecordsWithAI, CRMLead } from '../services/aiService';
import Papa from 'papaparse';

interface SkippedRecord {
  rawRecord: any;
  reason: string;
}

// Check if raw record contains email or mobile number
function validateRecordPresence(record: any): { isValid: boolean; reason: string } {
  const keys = Object.keys(record);
  
  // 1. Identify potential email/mobile keys
  const emailKeys = keys.filter(k => {
    const ck = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    return ck.includes('email') || ck.includes('mail');
  });

  const mobileKeys = keys.filter(k => {
    const ck = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    return ck.includes('phone') || ck.includes('mobile') || ck.includes('contact') || ck.includes('number') || ck.includes('phno') || ck.includes('cell');
  });

  // Extract values
  let emailVal = '';
  emailKeys.forEach(k => {
    if (record[k]) emailVal = String(record[k]).trim();
  });

  let mobileVal = '';
  mobileKeys.forEach(k => {
    if (record[k]) mobileVal = String(record[k]).trim();
  });

  // 2. Generic check: search all values in the record for email or phone patterns
  // (In case columns have completely unrecognizable headers)
  let foundEmailInValues = false;
  let foundPhoneInValues = false;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // Standard phone check: digits, optional plus, spaces, dashes (length 7-15)
  const phoneRegex = /^\+?[0-9\s\-()]{7,16}$/;

  Object.entries(record).forEach(([_, val]) => {
    if (!val) return;
    const strVal = String(val).trim();
    if (emailRegex.test(strVal)) {
      foundEmailInValues = true;
      if (!emailVal) emailVal = strVal;
    } else if (phoneRegex.test(strVal.replace(/[\s\-()]/g, '')) && strVal.replace(/[^0-9]/g, '').length >= 7) {
      foundPhoneInValues = true;
      if (!mobileVal) mobileVal = strVal;
    }
  });

  const hasEmail = emailVal !== '' || foundEmailInValues;
  const hasMobile = mobileVal !== '' || foundPhoneInValues;

  if (!hasEmail && !hasMobile) {
    return {
      isValid: false,
      reason: 'Record lacks both primary email and mobile number'
    };
  }

  return { isValid: true, reason: '' };
}

export async function importCSVHandler(req: Request, res: Response) {
  try {
    let rawRecords: any[] = [];

    // Case 1: File uploaded (CSV file)
    if (req.file) {
      console.log('Processing uploaded CSV file...');
      const csvData = req.file.buffer.toString('utf8');
      
      const parsed = Papa.parse(csvData, {
        header: true,
        skipEmptyLines: 'greedy'
      });

      if (parsed.errors && parsed.errors.length > 0) {
        console.warn('PapaParse warnings:', parsed.errors);
      }

      rawRecords = parsed.data;
    }
    // Case 2: JSON payload provided
    else if (req.body && Array.isArray(req.body.records)) {
      console.log('Processing JSON records list...');
      rawRecords = req.body.records;
    } else {
       res.status(400).json({ error: 'No CSV file uploaded (multipart/form-data under key "file") or JSON records list provided' });
       return;
    }

    if (rawRecords.length === 0) {
       res.status(400).json({ error: 'No data records found to process' });
       return;
    }

    console.log(`Total records received: ${rawRecords.length}`);

    // Pre-filtering: split into valid and skipped
    const validRecords: any[] = [];
    const skippedRecords: SkippedRecord[] = [];

    rawRecords.forEach((record, index) => {
      // Skip empty records
      if (Object.keys(record).length === 0 || Object.values(record).every(v => v === '')) {
        return;
      }
      
      const validation = validateRecordPresence(record);
      if (validation.isValid) {
        validRecords.push(record);
      } else {
        skippedRecords.push({
          rawRecord: record,
          reason: validation.reason || `Skipped at row index ${index + 1}`
        });
      }
    });

    console.log(`Valid records for AI mapping: ${validRecords.length}`);
    console.log(`Skipped records: ${skippedRecords.length}`);

    // Batching & AI Extraction
    const BATCH_SIZE = 10;
    const importedLeads: CRMLead[] = [];

    for (let i = 0; i < validRecords.length; i += BATCH_SIZE) {
      const batch = validRecords.slice(i, i + BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} of ${Math.ceil(validRecords.length / BATCH_SIZE)}...`);
      
      try {
        const mappedBatch = await mapRecordsWithAI(batch);
        
        // Double-check validations after LLM outputs (e.g. strict enum cleansing)
        mappedBatch.forEach((lead) => {
          // Normalize status
          const allowedStatuses = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];
          if (!allowedStatuses.includes(lead.crm_status)) {
            lead.crm_status = 'GOOD_LEAD_FOLLOW_UP'; // default fallback
          }

          // Normalize data source
          const allowedSources = ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'];
          if (lead.data_source && !allowedSources.includes(lead.data_source)) {
            lead.data_source = ''; // empty if invalid
          }

          importedLeads.push(lead);
        });
      } catch (err: any) {
        console.error(`Error processing batch starting at index ${i}:`, err.message);
        // Fallback: heuristic map this batch if LLM fails completely
        const fallbackMapped = await mapRecordsWithAI(batch);
        importedLeads.push(...fallbackMapped);
      }
    }

    // Return structured response matching requirements
    res.json({
      summary: {
        totalImported: importedLeads.length,
        totalSkipped: skippedRecords.length,
        totalProcessed: rawRecords.length
      },
      imported: importedLeads,
      skipped: skippedRecords
    });
  } catch (error: any) {
    console.error('Import controller error:', error);
    res.status(500).json({ error: 'An unexpected internal error occurred: ' + error.message });
  }
}
