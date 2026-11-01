import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import * as XLSX from 'xlsx';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const VENDORS_FILE = path.join(DATA_DIR, 'vendors.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'vendor_products.json');

// Ensure data directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Authorized Administrator Configuration
const AUTHORIZED_ADMIN_EMAIL = 'kiran@ingrainarchitects.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Ingrain@Admin2026';
const JWT_SECRET = process.env.JWT_SECRET || 'ingrain_secure_secret_key_2026_vendor_portal';

// In-memory valid sessions (token -> expiry timestamp)
const activeSessions = new Map<string, { email: string; expiresAt: number }>();

// Body parser with 50MB limit to handle 20MB catalogue attachments (base64)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Helper Functions for Data Persistence
function readJsonFile<T>(filePath: string, defaultVal: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultVal, null, 2), 'utf-8');
      return defaultVal;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return defaultVal;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

// Seed initial realistic data if database is empty
function initializeDatabase() {
  const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
  const products = readJsonFile<any[]>(PRODUCTS_FILE, []);

  if (vendors.length === 0) {
    const seedVendors = [
      {
        id: 'ING-VEN-2026-00001',
        companyName: 'Apex Façade Systems Pvt Ltd',
        productScopes: ['Façade', 'Structural', 'Building Materials'],
        region: ['Pan India', 'West India'],
        officeAddress: 'Plot 42, MIDC Industrial Area, Andheri East, Mumbai, Maharashtra 400093',
        contactPerson: 'Rajesh Sharma',
        designation: 'Director of Business Development',
        mobileNumber: '9820145678',
        attachment: {
          fileName: 'Apex_Facade_Catalogue_2026.pdf',
          fileSize: 4200000,
          fileType: 'application/pdf',
          fileUrl: null,
        },
        registrationDate: '2026-10-05T10:30:00.000Z',
        status: 'Approved',
      },
      {
        id: 'ING-VEN-2026-00002',
        companyName: 'Lumina Architectural Lighting',
        productScopes: ['Lighting', 'Electrical'],
        region: ['North India', 'West India'],
        officeAddress: 'Unit 204, Okhla Phase III, New Delhi, Delhi 110020',
        contactPerson: 'Ananya Deshmukh',
        designation: 'Senior Product Specialist',
        mobileNumber: '9811234567',
        attachment: {
          fileName: 'Lumina_Architectural_Profile.pdf',
          fileSize: 2850000,
          fileType: 'application/pdf',
          fileUrl: null,
        },
        registrationDate: '2026-10-10T14:15:00.000Z',
        status: 'Pending Review',
      },
      {
        id: 'ING-VEN-2026-00003',
        companyName: 'TerraCraft Flooring & Surfaces',
        productScopes: ['Flooring', 'Building Materials', 'Interior'],
        region: ['South India', 'Central India'],
        officeAddress: '12B Industrial Suburb, Yeshwanthpur, Bengaluru, Karnataka 560022',
        contactPerson: 'Vikram Venkatesh',
        designation: 'Managing Partner',
        mobileNumber: '9845012345',
        attachment: null,
        registrationDate: '2026-10-11T09:45:00.000Z',
        status: 'Pending Review',
      },
    ];

    const seedProducts = [
      {
        id: 'PROD-2026-00001',
        vendorId: 'ING-VEN-2026-00001',
        name: 'Unitized Structural Glazing System (UGS-75)',
        category: 'Façade',
        description: 'Thermally broken unitized curtain wall system engineered for high-rise commercial towers with double-glazed low-E IGUs and wind load certification up to 2.5 kPa.',
      },
      {
        id: 'PROD-2026-00002',
        vendorId: 'ING-VEN-2026-00001',
        name: 'Perforated Architectural Aluminium Louvers',
        category: 'Building Materials',
        description: 'Grade 6063-T6 extruded architectural aluminium louvers with PVDF 3-coat metallic finish for solar shading and aesthetic envelope applications.',
      },
      {
        id: 'PROD-2026-00003',
        vendorId: 'ING-VEN-2026-00002',
        name: 'Architectural Recessed Linear LED Luminaires',
        category: 'Lighting',
        description: 'High-CRI (95+) dark-light reflector recessed magnetic track linear lighting with DALI-2 dimming protocol and interchangeable beam angles (15°, 30°, 45°).',
      },
      {
        id: 'PROD-2026-00004',
        vendorId: 'ING-VEN-2026-00002',
        name: 'Outdoor Inground Uplighters & Façade Grazers',
        category: 'Lighting',
        description: 'IP67 walk-over stainless steel 316L housing uplighters with honeycomb glare louvers and asymmetrical optical distributions for architectural wall grazing.',
      },
      {
        id: 'PROD-2026-00005',
        vendorId: 'ING-VEN-2026-00003',
        name: 'Seamless Terrazzo Agglomerate Slabs & Tiles',
        category: 'Flooring',
        description: 'Engineered resin-bonded Italian marble aggregate terrazzo slabs in 1200x600mm and bespoke bespoke color palettes with high abrasion resistance (PEI IV).',
      },
    ];

    writeJsonFile(VENDORS_FILE, seedVendors);
    writeJsonFile(PRODUCTS_FILE, seedProducts);
  }
}

initializeDatabase();

// Generate next registration ID in sequence (e.g. ING-VEN-2026-00004)
function getNextRegistrationId(): string {
  const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
  const currentYear = new Date().getFullYear();
  let maxSeq = 0;

  for (const v of vendors) {
    if (v.id && typeof v.id === 'string') {
      const match = v.id.match(/^ING-VEN-\d{4}-(\d+)$/);
      if (match) {
        const seq = parseInt(match[1], 10);
        if (seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
  }

  const nextSeq = maxSeq + 1;
  const padded = String(nextSeq).padStart(5, '0');
  return `ING-VEN-${currentYear}-${padded}`;
}

// Admin Authentication Middleware
function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing or invalid authorization token' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const session = activeSessions.get(token);

  if (!session || session.expiresAt < Date.now()) {
    if (session) activeSessions.delete(token);
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }

  // Extend session on activity (sliding window: 8 hours)
  session.expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  next();
}

// -------------------------------------------------------------
// API ROUTES
// -------------------------------------------------------------

// Admin Login
app.post('/api/admin/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (normalizedEmail !== AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
    res.status(401).json({ error: 'Invalid credentials. Only the authorized administrator may access this portal.' });
    return;
  }

  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: 'Incorrect administrator password.' });
    return;
  }

  // Issue random secure token
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
  activeSessions.set(token, { email: AUTHORIZED_ADMIN_EMAIL, expiresAt });

  res.json({
    success: true,
    token,
    admin: {
      email: AUTHORIZED_ADMIN_EMAIL,
      name: 'Administrator',
    },
  });
});

// Admin Verify Token
app.get('/api/admin/verify', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ authenticated: false });
    return;
  }

  const token = authHeader.split(' ')[1];
  const session = activeSessions.get(token);

  if (!session || session.expiresAt < Date.now()) {
    if (session) activeSessions.delete(token);
    res.status(401).json({ authenticated: false });
    return;
  }

  res.json({ authenticated: true, email: session.email });
});

// Admin Logout
app.post('/api/admin/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    activeSessions.delete(token);
  }
  res.json({ success: true });
});

// File Upload endpoint for company profile / product catalogue
app.post('/api/upload', (req: Request, res: Response) => {
  try {
    const { fileName, fileType, base64Data, fileSize } = req.body;

    if (!fileName || !base64Data) {
      res.status(400).json({ error: 'Missing file name or data' });
      return;
    }

    // Validate extension
    const ext = path.extname(fileName).toLowerCase();
    if (!['.pdf', '.ppt', '.pptx'].includes(ext)) {
      res.status(400).json({ error: 'Only PDF, PPT, and PPTX files are allowed.' });
      return;
    }

    // Check size limit: 20MB (approx 28MB in base64)
    if (fileSize && fileSize > 20 * 1024 * 1024) {
      res.status(400).json({ error: 'File size exceeds maximum allowed limit of 20 MB.' });
      return;
    }

    // Save to disk securely
    const fileId = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    const filePath = path.join(UPLOADS_DIR, fileId);
    const buffer = Buffer.from(base64Data, 'base64');

    fs.writeFileSync(filePath, buffer);

    const fileUrl = `/api/uploads/${fileId}`;

    res.json({
      success: true,
      fileUrl,
      fileName,
      fileSize: buffer.length,
      fileType: fileType || 'application/octet-stream',
    });
  } catch (err: any) {
    console.error('File upload error:', err);
    res.status(500).json({ error: 'Failed to process file upload.' });
  }
});

// Serve uploaded files
app.get('/api/uploads/:fileId', (req: Request, res: Response) => {
  const { fileId } = req.params;
  const safeFilename = path.basename(fileId);
  const filePath = path.join(UPLOADS_DIR, safeFilename);

  if (!fs.existsSync(filePath)) {
    res.status(404).send('File not found');
    return;
  }

  res.sendFile(filePath);
});

// Public Vendor Registration (Single-page submission)
app.post('/api/vendors', (req: Request, res: Response) => {
  try {
    const {
      companyName,
      productScopes,
      region,
      officeAddress,
      contactPerson,
      designation,
      mobileNumber,
      products,
      attachment,
    } = req.body;

    // Validate mandatory fields
    if (!companyName || typeof companyName !== 'string' || !companyName.trim()) {
      res.status(400).json({ error: 'Vendor / Company Name is mandatory.' });
      return;
    }

    if (!Array.isArray(productScopes) || productScopes.length === 0) {
      res.status(400).json({ error: 'Please select at least one Product Scope.' });
      return;
    }

    if (!Array.isArray(region) || region.length === 0) {
      res.status(400).json({ error: 'Please select at least one Region.' });
      return;
    }

    if (!officeAddress || typeof officeAddress !== 'string' || !officeAddress.trim()) {
      res.status(400).json({ error: 'Office Address is mandatory.' });
      return;
    }

    if (!contactPerson || typeof contactPerson !== 'string' || !contactPerson.trim()) {
      res.status(400).json({ error: 'Contact Person is mandatory.' });
      return;
    }

    // Validate Indian mobile number (e.g. 10 digits starting with 6-9, optional +91 or 0 prefix)
    const cleanedMobile = String(mobileNumber || '').replace(/[\s\-()]/g, '');
    const mobileRegex = /^(?:(?:\+?91|0)?[6-9]\d{9})$/;
    if (!mobileRegex.test(cleanedMobile)) {
      res.status(400).json({
        error: 'Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).',
      });
      return;
    }

    // Validate products (at least one product with name and category)
    if (!Array.isArray(products) || products.length === 0) {
      res.status(400).json({ error: 'Please add at least one product under Product Details.' });
      return;
    }

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      if (!p.name || !String(p.name).trim()) {
        res.status(400).json({ error: `Product Name is required for Product #${i + 1}.` });
        return;
      }
      if (!p.category || !String(p.category).trim()) {
        res.status(400).json({ error: `Product Category is required for Product #${i + 1}.` });
        return;
      }
    }

    // Generate unique Registration ID
    const registrationId = getNextRegistrationId();
    const registrationDate = new Date().toISOString();

    const newVendor = {
      id: registrationId,
      companyName: companyName.trim(),
      productScopes: productScopes.map((s: string) => s.trim()).filter(Boolean),
      region: region.map((r: string) => r.trim()).filter(Boolean),
      officeAddress: officeAddress.trim(),
      contactPerson: contactPerson.trim(),
      designation: (designation || '').trim(),
      mobileNumber: cleanedMobile.replace(/^(?:\+?91|0)/, ''), // Store clean 10-digit
      attachment: attachment ? {
        fileName: attachment.fileName,
        fileSize: attachment.fileSize,
        fileType: attachment.fileType,
        fileUrl: attachment.fileUrl || null,
        dataUrl: attachment.dataUrl || null,
      } : null,
      registrationDate,
      status: 'Pending Review',
    };

    // Save Vendor to Vendors database
    const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
    vendors.push(newVendor);
    writeJsonFile(VENDORS_FILE, vendors);

    // Save linked products to Vendor Products database
    const allProducts = readJsonFile<any[]>(PRODUCTS_FILE, []);
    const savedProducts: any[] = [];

    products.forEach((prod: any, idx: number) => {
      const prodRecord = {
        id: `PROD-${Date.now().toString().slice(-6)}-${String(idx + 1).padStart(3, '0')}`,
        vendorId: registrationId,
        name: prod.name.trim(),
        category: prod.category.trim(),
        description: (prod.description || '').trim(),
      };
      allProducts.push(prodRecord);
      savedProducts.push(prodRecord);
    });

    writeJsonFile(PRODUCTS_FILE, allProducts);

    res.status(201).json({
      success: true,
      registrationId,
      message: 'Thank you for registering with INGRAIN. Your vendor registration has been submitted successfully.',
      vendor: {
        ...newVendor,
        products: savedProducts,
      },
    });
  } catch (err: any) {
    console.error('Registration submission error:', err);
    res.status(500).json({ error: 'An unexpected error occurred while saving registration.' });
  }
});

// Admin: Get all vendors with linked products
app.get('/api/vendors', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
    const products = readJsonFile<any[]>(PRODUCTS_FILE, []);

    // Create a map of vendorId -> products[]
    const productMap = new Map<string, any[]>();
    for (const prod of products) {
      if (!productMap.has(prod.vendorId)) {
        productMap.set(prod.vendorId, []);
      }
      productMap.get(prod.vendorId)!.push(prod);
    }

    const vendorsWithProducts = vendors.map((v) => ({
      ...v,
      products: productMap.get(v.id) || [],
    }));

    // Sort descending by registration date
    vendorsWithProducts.sort((a, b) => new Date(b.registrationDate).getTime() - new Date(a.registrationDate).getTime());

    res.json(vendorsWithProducts);
  } catch (err: any) {
    console.error('Fetch vendors error:', err);
    res.status(500).json({ error: 'Failed to retrieve vendor records.' });
  }
});

// Admin: Update vendor status
app.patch('/api/vendors/:id/status', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['Pending Review', 'Approved', 'Rejected'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
      return;
    }

    const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
    const vendorIdx = vendors.findIndex((v) => v.id === id);

    if (vendorIdx === -1) {
      res.status(404).json({ error: `Vendor with ID ${id} not found.` });
      return;
    }

    vendors[vendorIdx].status = status;
    writeJsonFile(VENDORS_FILE, vendors);

    res.json({
      success: true,
      vendor: vendors[vendorIdx],
    });
  } catch (err: any) {
    console.error('Update status error:', err);
    res.status(500).json({ error: 'Failed to update vendor status.' });
  }
});

// Admin: Update usedByIngrain status
app.patch('/api/vendors/:id/used-by-ingrain', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { usedByIngrain } = req.body;

    const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
    const vendorIdx = vendors.findIndex((v) => v.id === id);

    if (vendorIdx === -1) {
      res.status(404).json({ error: `Vendor with ID ${id} not found.` });
      return;
    }

    vendors[vendorIdx].usedByIngrain = Boolean(usedByIngrain);
    writeJsonFile(VENDORS_FILE, vendors);

    res.json({
      success: true,
      vendor: vendors[vendorIdx],
    });
  } catch (err: any) {
    console.error('Update used-by-ingrain error:', err);
    res.status(500).json({ error: 'Failed to update used-by-ingrain status.' });
  }
});

// Admin: Delete vendor registration and associated products
app.delete('/api/vendors/:id', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
    const newVendors = vendors.filter((v) => v.id !== id);

    if (vendors.length === newVendors.length) {
      res.status(404).json({ error: `Vendor with ID ${id} not found.` });
      return;
    }

    writeJsonFile(VENDORS_FILE, newVendors);

    // Delete associated products
    const products = readJsonFile<any[]>(PRODUCTS_FILE, []);
    const remainingProducts = products.filter((p) => p.vendorId !== id);
    writeJsonFile(PRODUCTS_FILE, remainingProducts);

    res.json({ success: true, message: `Vendor ${id} deleted successfully.` });
  } catch (err: any) {
    console.error('Delete vendor error:', err);
    res.status(500).json({ error: 'Failed to delete vendor.' });
  }
});

// Admin: Export vendors & products to Excel (.xlsx)
app.get('/api/admin/export', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const vendors = readJsonFile<any[]>(VENDORS_FILE, []);
    const products = readJsonFile<any[]>(PRODUCTS_FILE, []);

    // Create map for product counts
    const productMap = new Map<string, any[]>();
    for (const prod of products) {
      if (!productMap.has(prod.vendorId)) {
        productMap.set(prod.vendorId, []);
      }
      productMap.get(prod.vendorId)!.push(prod);
    }

    // 1. Sheet: Vendors Master
    const vendorRows = vendors.map((v) => {
      const vProds = productMap.get(v.id) || [];
      return {
        'Registration ID': v.id,
        'Vendor / Company Name': v.companyName,
        'Product Scope': Array.isArray(v.productScopes) ? v.productScopes.join(', ') : '',
        'Region': Array.isArray(v.region) ? v.region.join(', ') : '',
        'Office Address': v.officeAddress,
        'Contact Person': v.contactPerson,
        'Designation': v.designation || 'N/A',
        'Mobile Number': v.mobileNumber,
        'Product Details': `${vProds.length} Products`,
        'Company Profile File': v.attachment ? v.attachment.fileName : 'Not Uploaded',
        'Used by INGRAIN Before': v.usedByIngrain ? 'Yes' : 'No',
        'Status': v.status,
        'Registration Date': new Date(v.registrationDate).toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
    });

    // 2. Sheet: Vendor Products Detail
    const productRows = products.map((p) => {
      const parentVendor = vendors.find((v) => v.id === p.vendorId);
      return {
        'Vendor Registration ID': p.vendorId,
        'Vendor / Company Name': parentVendor ? parentVendor.companyName : 'Unknown',
        'Product ID': p.id,
        'Product Name': p.name,
        'Product Category': p.category,
        'Product Description / Specifications': p.description,
      };
    });

    const wb = XLSX.utils.book_new();
    const wsVendors = XLSX.utils.json_to_sheet(vendorRows);
    const wsProducts = XLSX.utils.json_to_sheet(productRows);

    XLSX.utils.book_append_sheet(wb, wsVendors, 'Vendors Master');
    XLSX.utils.book_append_sheet(wb, wsProducts, 'Product Details');

    const wbBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const filename = `INGRAIN_Vendors_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(wbBuffer);
  } catch (err: any) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to generate Excel export.' });
  }
});

// -------------------------------------------------------------
// VITE DEV MIDDLEWARE / STATIC ASSETS
// -------------------------------------------------------------
async function setupApp() {
  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (isProduction && fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`INGRAIN Vendor Portal server running at http://localhost:${PORT}`);
  });
}

setupApp();
