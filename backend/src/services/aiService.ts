import dotenv from 'dotenv';
dotenv.config();

export interface CRMLead {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE' | '';
  crm_note: string;
  data_source: 'leads_on_demand' | 'meridian_tower' | 'eden_park' | 'varah_swamy' | 'sarjapur_plots' | '';
  possession_time: string;
  description: string;
}

// Heuristic Mapper (runs if MOCK_MODE=true or no keys are configured)
export function mapHeuristicMock(records: any[]): CRMLead[] {
  return records.map((record) => {
    // Helper to find value by case-insensitive key patterns
    const findValue = (patterns: string[]): string => {
      const keys = Object.keys(record);
      for (const pattern of patterns) {
        const foundKey = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(pattern.toLowerCase()));
        if (foundKey && record[foundKey] !== undefined && record[foundKey] !== null) {
          return String(record[foundKey]).trim();
        }
      }
      return '';
    };

    // Extract raw values
    const rawEmail = findValue(['email', 'mail', 'emailaddress']);
    const rawPhone = findValue(['phone', 'mobile', 'contact', 'number', 'phno', 'cell']);
    const rawName = findValue(['name', 'fullname', 'leadname', 'firstname', 'lastname', 'contactname']);
    const rawCompany = findValue(['company', 'organization', 'org', 'firm', 'business']);
    const rawCity = findValue(['city', 'location', 'town']);
    const rawState = findValue(['state', 'province', 'region']);
    const rawCountry = findValue(['country', 'nation']);
    const rawLeadOwner = findValue(['owner', 'leadowner', 'assignedto', 'agent']);
    const rawStatus = findValue(['status', 'crmstatus', 'stage', 'leadstatus']);
    const rawSource = findValue(['source', 'datasource', 'channel', 'leadsource']);
    const rawPossession = findValue(['possession', 'possessiontime', 'handover', 'possessiondate']);
    const rawDesc = findValue(['description', 'notes', 'remarks', 'comment', 'about']);
    const rawDate = findValue(['date', 'created', 'createdat', 'timestamp', 'time']);

    // Date formatting
    let formattedDate = rawDate;
    if (!formattedDate) {
      formattedDate = new Date().toISOString();
    } else {
      try {
        const d = new Date(formattedDate);
        if (isNaN(d.getTime())) {
          formattedDate = new Date().toISOString();
        } else {
          formattedDate = d.toISOString();
        }
      } catch {
        formattedDate = new Date().toISOString();
      }
    }

    // Phone / Country code parsing
    let countryCode = '';
    let mobileNum = rawPhone.replace(/\s+/g, '');
    if (mobileNum.startsWith('+')) {
      // E.g., +919876543210
      const match = mobileNum.match(/^\+(\d{1,4})(\d{10})$/);
      if (match) {
        countryCode = '+' + match[1];
        mobileNum = match[2];
      } else {
        // Fallback for weird lengths
        countryCode = mobileNum.substring(0, 3);
        mobileNum = mobileNum.substring(3);
      }
    } else if (mobileNum.length > 10 && (mobileNum.startsWith('91') || mobileNum.startsWith('1'))) {
      // Country codes without + prefix
      if (mobileNum.startsWith('91')) {
        countryCode = '+91';
        mobileNum = mobileNum.substring(2);
      } else if (mobileNum.startsWith('1')) {
        countryCode = '+1';
        mobileNum = mobileNum.substring(1);
      }
    }

    // CRM Status mapping
    let crmStatus: CRMLead['crm_status'] = '';
    const statusLower = rawStatus.toLowerCase();
    if (statusLower.includes('sale') || statusLower.includes('done') || statusLower.includes('close')) {
      crmStatus = 'SALE_DONE';
    } else if (statusLower.includes('follow') || statusLower.includes('good') || statusLower.includes('interested')) {
      crmStatus = 'GOOD_LEAD_FOLLOW_UP';
    } else if (statusLower.includes('busy') || statusLower.includes('noanswer') || statusLower.includes('notconnect') || statusLower.includes('dial')) {
      crmStatus = 'DID_NOT_CONNECT';
    } else if (statusLower.includes('bad') || statusLower.includes('junk') || statusLower.includes('notinterested') || statusLower.includes('invalid')) {
      crmStatus = 'BAD_LEAD';
    } else {
      // default fallback
      crmStatus = 'GOOD_LEAD_FOLLOW_UP';
    }

    // Data Source mapping
    let dataSource: CRMLead['data_source'] = '';
    const srcLower = rawSource.toLowerCase().replace(/[^a-z_]/g, '');
    if (srcLower.includes('demand') || srcLower.includes('on_demand')) {
      dataSource = 'leads_on_demand';
    } else if (srcLower.includes('meridian') || srcLower.includes('tower')) {
      dataSource = 'meridian_tower';
    } else if (srcLower.includes('eden') || srcLower.includes('park')) {
      dataSource = 'eden_park';
    } else if (srcLower.includes('varah') || srcLower.includes('swamy')) {
      dataSource = 'varah_swamy';
    } else if (srcLower.includes('sarjapur') || srcLower.includes('plots') || srcLower.includes('plot')) {
      dataSource = 'sarjapur_plots';
    }

    // Build the notes according to requirements
    const extraNotes: string[] = [];
    if (rawDesc && rawDesc !== rawNotesFromUnmapped(record)) {
      extraNotes.push(`Description: ${rawDesc}`);
    }

    // Collect all unmapped columns
    const mappedPatterns = ['name', 'fullname', 'leadname', 'firstname', 'lastname', 'email', 'mail', 'phone', 'mobile', 'contact', 'number', 'company', 'city', 'state', 'country', 'owner', 'status', 'source', 'possession', 'date', 'created', 'timestamp', 'description', 'remarks', 'notes', 'comment'];
    const keys = Object.keys(record);
    const unmappedInfo: string[] = [];
    keys.forEach(k => {
      const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
      const isMapped = mappedPatterns.some(pat => cleanKey.includes(pat));
      if (!isMapped && record[k] !== undefined && record[k] !== null && String(record[k]).trim() !== '') {
        unmappedInfo.push(`${k}: ${record[k]}`);
      }
    });

    if (unmappedInfo.length > 0) {
      extraNotes.push(`Unmapped metadata: [${unmappedInfo.join(', ')}]`);
    }

    return {
      created_at: formattedDate,
      name: rawName || 'Unknown Lead',
      email: rawEmail,
      country_code: countryCode,
      mobile_without_country_code: mobileNum,
      company: rawCompany,
      city: rawCity,
      state: rawState,
      country: rawCountry,
      lead_owner: rawLeadOwner,
      crm_status: crmStatus,
      crm_note: extraNotes.join(' | ') || rawDesc || 'Mapped via mock system heuristic',
      data_source: dataSource,
      possession_time: rawPossession,
      description: rawDesc
    };
  });
}

function rawNotesFromUnmapped(record: any): string {
  // Utility just to avoid duplicate strings in desc/notes
  return '';
}

// AI Mapping using Gemini REST API (Structured Output / JSON Schema mode)
async function callGemini(records: any[], apiKey: string): Promise<CRMLead[]> {
  const modelName = 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  const prompt = `You are a CRM Data Extraction specialist. Map the following list of raw CSV row records to our standard CRM Lead schema.
  
Allowed values rules:
1. crm_status MUST be strictly one of: "GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE", or "" if unknown.
2. data_source MUST be strictly one of: "leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots", or "" if unknown.
3. If multiple email addresses are present in the record, put the first one in the "email" field and append the rest into the "crm_note".
4. If multiple phone numbers are present, put the first in "mobile_without_country_code" (after extracting the country code) and append the rest into "crm_note".
5. Extra columns that do not map to the main fields should have their keys and values appended to the "crm_note" field.
6. The created_at date must be parseable in Javascript (ISO format preferred).

Here are the raw records to extract:
${JSON.stringify(records, null, 2)}

Return a JSON array of CRM Lead objects.`;

  const responseSchema = {
    type: 'ARRAY',
    description: 'List of extracted CRM leads matching the target schema',
    items: {
      type: 'OBJECT',
      properties: {
        created_at: { type: 'STRING', description: 'ISO 8601 or JS parseable date string' },
        name: { type: 'STRING' },
        email: { type: 'STRING' },
        country_code: { type: 'STRING', description: 'Dialing code prefix like +91 or +1' },
        mobile_without_country_code: { type: 'STRING', description: 'Mobile number without country prefix' },
        company: { type: 'STRING' },
        city: { type: 'STRING' },
        state: { type: 'STRING' },
        country: { type: 'STRING' },
        lead_owner: { type: 'STRING' },
        crm_status: { 
          type: 'STRING', 
          enum: ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE', '']
        },
        crm_note: { type: 'STRING', description: 'Aggregated extra details, extra emails/phones, or notes' },
        data_source: { 
          type: 'STRING', 
          enum: ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots', '']
        },
        possession_time: { type: 'STRING' },
        description: { type: 'STRING' }
      },
      required: [
        'created_at', 'name', 'email', 'country_code', 'mobile_without_country_code', 
        'company', 'city', 'state', 'country', 'lead_owner', 'crm_status', 
        'crm_note', 'data_source', 'possession_time', 'description'
      ]
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API returned error ${response.status}: ${errorText}`);
  }

  const resJson = (await response.json()) as any;
  const rawText = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini API');
  }

  return JSON.parse(rawText) as CRMLead[];
}

// AI Mapping using OpenAI REST API
async function callOpenAI(records: any[], apiKey: string): Promise<CRMLead[]> {
  const url = 'https://api.openai.com/v1/chat/completions';

  const prompt = `Map the following list of raw CSV row records to our standard CRM Lead schema.
Allowed values rules:
1. crm_status MUST be strictly one of: "GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE", or "" if unknown.
2. data_source MUST be strictly one of: "leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots", or "" if unknown.
3. If multiple email addresses are present in the record, put the first one in the "email" field and append the rest into the "crm_note".
4. If multiple phone numbers are present, put the first in "mobile_without_country_code" (after extracting the country code) and append the rest into "crm_note".
5. Extra columns that do not map to the main fields should have their keys and values appended to the "crm_note" field.
6. The created_at date must be parseable in Javascript (ISO format preferred).

Raw records:
${JSON.stringify(records)}`;

  const jsonSchema = {
    name: "crm_leads_mapping",
    strict: true,
    schema: {
      type: "object",
      properties: {
        leads: {
          type: "array",
          items: {
            type: "object",
            properties: {
              created_at: { type: "string" },
              name: { type: "string" },
              email: { type: "string" },
              country_code: { type: "string" },
              mobile_without_country_code: { type: "string" },
              company: { type: "string" },
              city: { type: "string" },
              state: { type: "string" },
              country: { type: "string" },
              lead_owner: { type: "string" },
              crm_status: { 
                type: "string", 
                enum: ["GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE", ""] 
              },
              crm_note: { type: "string" },
              data_source: { 
                type: "string", 
                enum: ["leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots", ""] 
              },
              possession_time: { type: "string" },
              description: { type: "string" }
            },
            required: [
              "created_at", "name", "email", "country_code", "mobile_without_country_code", 
              "company", "city", "state", "country", "lead_owner", "crm_status", 
              "crm_note", "data_source", "possession_time", "description"
            ],
            additionalProperties: false
          }
        }
      },
      required: ["leads"],
      additionalProperties: false
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a structured lead parser. Output valid JSON adhering to the specified schema.' },
        { role: 'user', content: prompt }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: jsonSchema
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API returned error ${response.status}: ${errorText}`);
  }

  const resJson = (await response.json()) as any;
  const rawText = resJson.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error('Empty response from OpenAI API');
  }

  const parsed = JSON.parse(rawText);
  return parsed.leads as CRMLead[];
}

export async function mapRecordsWithAI(records: any[]): Promise<CRMLead[]> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAIKey = process.env.OPENAI_API_KEY;
  const mockMode = process.env.MOCK_MODE === 'true';

  if (mockMode || (!geminiKey && !openAIKey)) {
    console.log('Using heuristic mock mapping (No API keys provided or MOCK_MODE=true)');
    // Add artificial delay to simulate AI processing for UI evaluation
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return mapHeuristicMock(records);
  }

  if (geminiKey) {
    try {
      console.log('Calling Gemini API for intelligent CSV extraction...');
      return await callGemini(records, geminiKey);
    } catch (err: any) {
      console.error('Gemini extraction failed, falling back to mock: ', err.message);
      return mapHeuristicMock(records);
    }
  } else if (openAIKey) {
    try {
      console.log('Calling OpenAI API for intelligent CSV extraction...');
      return await callOpenAI(records, openAIKey);
    } catch (err: any) {
      console.error('OpenAI extraction failed, falling back to mock: ', err.message);
      return mapHeuristicMock(records);
    }
  }

  return mapHeuristicMock(records);
}
