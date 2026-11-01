import React, { useState, useRef } from 'react';
import {
  PRODUCT_SCOPE_OPTIONS,
  REGION_OPTIONS,
  PRODUCT_CATEGORY_OPTIONS,
  VendorAttachment,
  VendorRegistrationPayload,
} from '../types';
import { MultiSelectDropdown } from './MultiSelectDropdown';
import { SingleSelectDropdown } from './SingleSelectDropdown';
import {
  Upload,
  FileCheck,
  Trash2,
  Plus,
  CheckCircle2,
  Copy,
  AlertCircle,
  Package,
  Layers,
  Building,
  RefreshCw,
} from 'lucide-react';

interface ProductItem {
  id: string;
  name: string;
  category: string;
  otherCategory?: string;
  description: string;
}

interface FormErrors {
  companyName?: string;
  productScopes?: string;
  region?: string;
  officeAddress?: string;
  contactPerson?: string;
  mobileNumber?: string;
  products?: { [index: number]: { name?: string; category?: string } };
  general?: string;
  attachment?: string;
}

export const VendorRegistrationForm: React.FC = () => {
  // Form State
  const [companyName, setCompanyName] = useState('');
  const [productScopes, setProductScopes] = useState<string[]>([]);
  const [otherProductScope, setOtherProductScope] = useState('');
  const [region, setRegion] = useState<string[]>([]);
  const [officeAddress, setOfficeAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [designation, setDesignation] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  // Repeatable Product Details State
  const [products, setProducts] = useState<ProductItem[]>([
    {
      id: 'prod-init-1',
      name: '',
      category: '',
      description: '',
    },
  ]);

  // Attachment State
  const [attachment, setAttachment] = useState<VendorAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form Status
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [registeredId, setRegisteredId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Handle Add Product
  const handleAddProduct = () => {
    setProducts((prev) => [
      ...prev,
      {
        id: `prod-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: '',
        category: '',
        description: '',
      },
    ]);
  };

  // Handle Remove Product
  const handleRemoveProduct = (index: number) => {
    if (products.length <= 1) {
      // Clear instead of removing last item
      setProducts([
        {
          id: `prod-${Date.now()}`,
          name: '',
          category: '',
          description: '',
        },
      ]);
      return;
    }
    setProducts((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handle Product Field Change
  const handleProductChange = (index: number, field: keyof ProductItem, val: string) => {
    setProducts((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });

    // Clear individual error
    if (errors.products && errors.products[index]) {
      setErrors((prev) => {
        const prodErrors = { ...prev.products };
        if (prodErrors[index]) {
          delete prodErrors[index][field as 'name' | 'category'];
          if (Object.keys(prodErrors[index]).length === 0) {
            delete prodErrors[index];
          }
        }
        return { ...prev, products: prodErrors };
      });
    }
  };

  // File Upload Handling
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Allowed extensions
    const validTypes = [
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ];
    const extension = file.name.split('.').pop()?.toLowerCase();
    const isValidExt = ['pdf', 'ppt', 'pptx'].includes(extension || '');

    if (!isValidExt && !validTypes.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        attachment: 'Please upload only PDF, PPT, or PPTX format documents.',
      }));
      return;
    }

    // 20 MB Limit
    const maxBytes = 20 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrors((prev) => ({
        ...prev,
        attachment: 'The file size exceeds the maximum limit of 20 MB.',
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, attachment: undefined }));

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || `application/${extension}`,
        dataUrl: reader.result as string,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Format bytes
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Indian Mobile Number Validator
  const validateIndianMobile = (phone: string): boolean => {
    const cleaned = phone.replace(/[\s\-()]/g, '');
    const regex = /^(?:(?:\+?91|0)?[6-9]\d{9})$/;
    return regex.test(cleaned);
  };

  // Validate entire form
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!companyName.trim()) {
      newErrors.companyName = 'Vendor / Company Name is mandatory.';
    }

    if (productScopes.length === 0) {
      newErrors.productScopes = 'Please select at least one Product Scope.';
    }

    if (region.length === 0) {
      newErrors.region = 'Please select at least one Region.';
    }

    if (!officeAddress.trim()) {
      newErrors.officeAddress = 'Please enter your complete Office Address (including city & state).';
    }

    if (!contactPerson.trim()) {
      newErrors.contactPerson = 'Contact Person name is mandatory.';
    }

    if (!mobileNumber.trim()) {
      newErrors.mobileNumber = 'Mobile Number is mandatory.';
    } else if (!validateIndianMobile(mobileNumber)) {
      newErrors.mobileNumber =
        'Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).';
    }

    // Validate Products
    const prodErrors: { [index: number]: { name?: string; category?: string } } = {};
    let hasProdError = false;

    products.forEach((prod, idx) => {
      const itemError: { name?: string; category?: string } = {};
      if (!prod.name.trim()) {
        itemError.name = 'Product Name is required.';
        hasProdError = true;
      }
      if (!prod.category.trim()) {
        itemError.category = 'Product Category is required.';
        hasProdError = true;
      }
      if (Object.keys(itemError).length > 0) {
        prodErrors[idx] = itemError;
      }
    });

    if (hasProdError) {
      newErrors.products = prodErrors;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      // Smooth scroll to top of form or first error
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Prepare Final Product Scopes (append custom Other if provided)
      let finalScopes = [...productScopes];
      if (productScopes.includes('Other') && otherProductScope.trim()) {
        finalScopes = finalScopes.filter((s) => s !== 'Other');
        finalScopes.push(`Other: ${otherProductScope.trim()}`);
      }

      // Format Products
      const formattedProducts = products.map((p) => {
        const cat = p.category === 'Other' && p.otherCategory?.trim()
          ? `Other: ${p.otherCategory.trim()}`
          : p.category;
        return {
          name: p.name.trim(),
          category: cat,
          description: p.description.trim(),
        };
      });

      // Handle file upload if present
      let fileAttachmentData: VendorAttachment | null = null;
      if (attachment) {
        if (attachment.dataUrl && attachment.dataUrl.includes('base64,')) {
          const base64Data = attachment.dataUrl.split('base64,')[1];
          try {
            const uploadRes = await fetch('/api/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fileName: attachment.fileName,
                fileType: attachment.fileType,
                fileSize: attachment.fileSize,
                base64Data,
              }),
            });
            if (uploadRes.ok) {
              const uploadJson = await uploadRes.json();
              fileAttachmentData = {
                fileName: uploadJson.fileName,
                fileSize: uploadJson.fileSize,
                fileType: uploadJson.fileType,
                fileUrl: uploadJson.fileUrl,
              };
            } else {
              // Fallback to storing metadata
              fileAttachmentData = attachment;
            }
          } catch (err) {
            console.warn('Direct upload failed, preserving metadata:', err);
            fileAttachmentData = attachment;
          }
        } else {
          fileAttachmentData = attachment;
        }
      }

      const payload: VendorRegistrationPayload = {
        companyName: companyName.trim(),
        productScopes: finalScopes,
        region,
        officeAddress: officeAddress.trim(),
        contactPerson: contactPerson.trim(),
        designation: designation.trim(),
        mobileNumber: mobileNumber.trim(),
        products: formattedProducts,
        attachment: fileAttachmentData,
      };

      const response = await fetch('/api/vendors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit vendor registration');
      }

      setRegisteredId(data.registrationId);
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Submission failed:', err);
      setErrors((prev) => ({
        ...prev,
        general: err.message || 'An error occurred while submitting your registration. Please try again.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Copy registration ID to clipboard
  const handleCopyId = () => {
    if (registeredId) {
      navigator.clipboard.writeText(registeredId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2500);
    }
  };

  // Reset form for another submission
  const handleResetForm = () => {
    setCompanyName('');
    setProductScopes([]);
    setOtherProductScope('');
    setRegion([]);
    setOfficeAddress('');
    setContactPerson('');
    setDesignation('');
    setMobileNumber('');
    setProducts([
      {
        id: `prod-${Date.now()}`,
        name: '',
        category: '',
        description: '',
      },
    ]);
    setAttachment(null);
    setErrors({});
    setIsSuccess(false);
    setRegisteredId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SUCCESS CONFIRMATION VIEW
  if (isSuccess && registeredId) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/90 p-8 sm:p-12 text-center">
          <div className="w-16 h-16 bg-[#FF7900]/10 text-[#FF7900] rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#34383B] mb-3">
            Registration Submitted Successfully
          </h2>

          <p className="text-base sm:text-lg text-[#34383B]/80 max-w-xl mx-auto mb-8 font-normal leading-relaxed">
            Thank you for registering with INGRAIN. Your vendor registration has been submitted successfully.
          </p>

          <div className="bg-[#F4F5F7] border border-gray-200 rounded-xl p-6 max-w-md mx-auto mb-8 text-left">
            <span className="text-xs uppercase font-bold tracking-wider text-gray-500 block mb-1">
              Vendor Registration ID
            </span>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xl sm:text-2xl font-bold text-[#34383B] tracking-tight">
                {registeredId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-[#34383B] hover:text-[#FF7900] hover:border-[#FF7900] transition-colors shadow-xs"
              >
                {copiedId ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200/80 flex items-center justify-between text-xs text-gray-600">
              <span>Status: <strong className="text-amber-700 font-semibold">Pending Review</strong></span>
              <span>Date: <strong>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong></span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FF7900] hover:bg-[#e66d00] text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-xs"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Submit Another Registration</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // SINGLE-PAGE REGISTRATION FORM
  return (
    <div className="max-w-3xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      {/* Page Title & Subtitle */}
      <div className="mb-8 text-center sm:text-left border-b border-gray-200/80 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF7900]/10 text-[#FF7900] text-xs font-bold uppercase tracking-wider mb-2.5">
          <Layers className="w-3.5 h-3.5" />
          Official Registration Portal
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#34383B] tracking-tight">
          Vendor Registration
        </h1>
        <p className="mt-2 text-base text-gray-600 leading-relaxed font-normal">
          Register with INGRAIN by sharing your company details, product scope, product information, and company profile.
        </p>
      </div>

      {/* Main Single Form Container (Google Forms styled card) */}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* General Error Banner */}
        {errors.general && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600" />
            <p className="text-sm font-medium">{errors.general}</p>
          </div>
        )}

        {/* SECTION: COMPANY & CONTACT DETAILS */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200/90 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <Building className="w-5 h-5 text-[#FF7900]" />
            <h2 className="text-lg font-bold text-[#34383B]">Company & Contact Information</h2>
          </div>

          {/* 1. Vendor / Company Name */}
          <div>
            <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
              1. Vendor / Company Name <span className="text-[#FF7900]">*</span>
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                if (errors.companyName) setErrors((prev) => ({ ...prev, companyName: undefined }));
              }}
              placeholder="e.g. Acme Building Solutions Pvt Ltd"
              className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg transition-all focus:outline-hidden ${
                errors.companyName
                  ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                  : 'border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]'
              }`}
            />
            {errors.companyName && (
              <p className="mt-1 text-xs text-red-600 font-medium">{errors.companyName}</p>
            )}
          </div>

          {/* 2. Product Scope */}
          <div>
            <MultiSelectDropdown
              label="2. Product Scope"
              required
              options={PRODUCT_SCOPE_OPTIONS}
              selectedValues={productScopes}
              onChange={(vals) => {
                setProductScopes(vals);
                if (errors.productScopes) setErrors((prev) => ({ ...prev, productScopes: undefined }));
              }}
              placeholder="Select product scopes..."
              error={errors.productScopes}
              allowOther={true}
              otherValue={otherProductScope}
              onOtherChange={setOtherProductScope}
            />
            <p className="mt-1 text-xs text-gray-500">
              Select all scopes that apply. Selected scopes appear as removable tags.
            </p>
          </div>

          {/* 3. Region */}
          <div>
            <MultiSelectDropdown
              label="3. Region"
              required
              options={REGION_OPTIONS}
              selectedValues={region}
              onChange={(vals) => {
                setRegion(vals);
                if (errors.region) setErrors((prev) => ({ ...prev, region: undefined }));
              }}
              placeholder="Select operational regions..."
              error={errors.region}
            />
            <p className="mt-1 text-xs text-gray-500">
              Select one or multiple regions where your company supplies or provides services.
            </p>
          </div>

          {/* 4. Office Address */}
          <div>
            <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
              4. Office Address <span className="text-[#FF7900]">*</span>
            </label>
            <textarea
              rows={3}
              value={officeAddress}
              onChange={(e) => {
                setOfficeAddress(e.target.value);
                if (errors.officeAddress) setErrors((prev) => ({ ...prev, officeAddress: undefined }));
              }}
              placeholder="Enter complete office address, including unit/building, street, city, state, and postal code..."
              className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg transition-all focus:outline-hidden resize-y ${
                errors.officeAddress
                  ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                  : 'border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]'
              }`}
            />
            {errors.officeAddress && (
              <p className="mt-1 text-xs text-red-600 font-medium">{errors.officeAddress}</p>
            )}
          </div>

          {/* 5, 6, 7 Contact Details Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 5. Contact Person */}
            <div>
              <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
                5. Contact Person <span className="text-[#FF7900]">*</span>
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => {
                  setContactPerson(e.target.value);
                  if (errors.contactPerson) setErrors((prev) => ({ ...prev, contactPerson: undefined }));
                }}
                placeholder="Full name"
                className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg transition-all focus:outline-hidden ${
                  errors.contactPerson
                    ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]'
                }`}
              />
              {errors.contactPerson && (
                <p className="mt-1 text-xs text-red-600 font-medium">{errors.contactPerson}</p>
              )}
            </div>

            {/* 6. Designation */}
            <div>
              <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
                6. Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Sales Director, Manager"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-300 rounded-lg transition-all focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
              />
            </div>

            {/* 7. Mobile Number */}
            <div>
              <label className="block text-sm font-semibold text-[#34383B] mb-1.5">
                7. Mobile Number <span className="text-[#FF7900]">*</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value);
                    if (errors.mobileNumber) setErrors((prev) => ({ ...prev, mobileNumber: undefined }));
                  }}
                  placeholder="e.g. 9820123456"
                  maxLength={14}
                  className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg transition-all focus:outline-hidden ${
                    errors.mobileNumber
                      ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                      : 'border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]'
                  }`}
                />
              </div>
              {errors.mobileNumber && (
                <p className="mt-1 text-xs text-red-600 font-medium">{errors.mobileNumber}</p>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 8: PRODUCT DETAILS (Repeatable Product Entry) */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200/90 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <Package className="w-5 h-5 text-[#FF7900]" />
              <div>
                <h2 className="text-lg font-bold text-[#34383B]">8. Product Details</h2>
                <p className="text-xs text-gray-500">
                  Add products or materials you supply. You can register multiple products below.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddProduct}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#FF7900] hover:text-[#e66d00] bg-[#FF7900]/10 hover:bg-[#FF7900]/15 px-3 py-1.5 rounded-lg transition-colors self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Another Product</span>
            </button>
          </div>

          {/* Repeatable product entries list */}
          <div className="space-y-6">
            {products.map((prod, index) => {
              const itemError = errors.products?.[index];
              return (
                <div
                  key={prod.id}
                  className="p-5 sm:p-6 rounded-xl border border-gray-200 bg-[#FBFBFC] transition-all hover:border-gray-300 relative group"
                >
                  {/* Product Header Bar */}
                  <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-gray-200/70">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#34383B] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#34383B] text-white flex items-center justify-center text-[10px]">
                        {index + 1}
                      </span>
                      Product #{index + 1}
                    </span>

                    {products.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveProduct(index)}
                        className="text-gray-400 hover:text-red-600 text-xs font-medium inline-flex items-center gap-1 px-2 py-1 rounded-sm hover:bg-red-50 transition-colors"
                        title="Remove product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {/* Product Name */}
                    <div>
                      <label className="block text-xs font-semibold text-[#34383B] mb-1">
                        A. Product Name <span className="text-[#FF7900]">*</span>
                      </label>
                      <input
                        type="text"
                        value={prod.name}
                        onChange={(e) => handleProductChange(index, 'name', e.target.value)}
                        placeholder="e.g. Vitrified Tiles, Modular Furniture, LED Lights"
                        className={`w-full px-3 py-2 text-sm bg-white border rounded-lg transition-all focus:outline-hidden ${
                          itemError?.name
                            ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                            : 'border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]'
                        }`}
                      />
                      {itemError?.name && (
                        <p className="mt-1 text-xs text-red-600 font-medium">{itemError.name}</p>
                      )}
                    </div>

                    {/* Product Category */}
                    <div>
                      <SingleSelectDropdown
                        label="B. Product Category"
                        required
                        options={PRODUCT_CATEGORY_OPTIONS}
                        value={prod.category}
                        onChange={(val) => handleProductChange(index, 'category', val)}
                        placeholder="Select category..."
                        error={itemError?.category}
                      />
                    </div>
                  </div>

                  {/* Product Category "Other" Input if selected */}
                  {prod.category === 'Other' && (
                    <div className="mb-4">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Specify Other Category
                      </label>
                      <input
                        type="text"
                        value={prod.otherCategory || ''}
                        onChange={(e) => handleProductChange(index, 'otherCategory', e.target.value)}
                        placeholder="Enter custom category name..."
                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900]"
                      />
                    </div>
                  )}

                  {/* Product Description / Specifications */}
                  <div>
                    <label className="block text-xs font-semibold text-[#34383B] mb-1">
                      C. Product Description / Specifications
                    </label>
                    <textarea
                      rows={3}
                      value={prod.description}
                      onChange={(e) => handleProductChange(index, 'description', e.target.value)}
                      placeholder="Mention specifications, material grade, technical standards, available sizes, custom finishes, and applications..."
                      className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg transition-all focus:outline-hidden focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] resize-y"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Another Product Button */}
          <div className="pt-2 flex justify-start">
            <button
              type="button"
              onClick={handleAddProduct}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#FF7900] text-[#FF7900] hover:bg-[#FF7900] hover:text-white font-bold text-sm transition-all shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Another Product</span>
            </button>
          </div>
        </div>

        {/* SECTION 9: COMPANY PROFILE / PRODUCT CATALOGUE ATTACHMENT */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-200/90 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
            <FileCheck className="w-5 h-5 text-[#FF7900]" />
            <div>
              <h2 className="text-lg font-bold text-[#34383B]">
                9. Upload Company Profile / Product Catalogue
              </h2>
              <p className="text-xs text-gray-500">
                Supported formats: PDF, PPT, PPTX. Maximum file size: 20 MB.
              </p>
            </div>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            className="hidden"
          />

          {!attachment ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                errors.attachment
                  ? 'border-red-300 bg-red-50/50'
                  : 'border-gray-300 hover:border-[#FF7900] bg-gray-50/50 hover:bg-[#FF7900]/5'
              }`}
            >
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3 group-hover:text-[#FF7900]" />
              <p className="text-sm font-semibold text-[#34383B] mb-1">
                Click to browse or drag and drop your document here
              </p>
              <p className="text-xs text-gray-500">
                PDF, PPT, or PPTX files up to 20 MB
              </p>
            </div>
          ) : (
            <div className="bg-[#F4F5F7] border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#34383B] text-white flex items-center justify-center flex-shrink-0">
                  <FileCheck className="w-5 h-5 text-[#FF7900]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#34383B] truncate">
                    {attachment.fileName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatBytes(attachment.fileSize)} • {attachment.fileName.split('.').pop()?.toUpperCase()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-semibold text-[#34383B] hover:text-[#FF7900] bg-white border border-gray-200 rounded-lg hover:border-[#FF7900] transition-colors"
                >
                  Replace File
                </button>
                <button
                  type="button"
                  onClick={handleRemoveAttachment}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove file"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {errors.attachment && (
            <p className="text-xs text-red-600 font-medium">{errors.attachment}</p>
          )}
        </div>

        {/* SECTION 10: SUBMIT BUTTON */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            Fields marked with <span className="text-[#FF7900] font-bold">*</span> are mandatory.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto min-w-[240px] bg-[#FF7900] hover:bg-[#e66d00] active:scale-[0.99] text-white font-extrabold py-4 px-10 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed uppercase tracking-wider text-sm flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Submitting Registration...</span>
              </>
            ) : (
              <span>SUBMIT REGISTRATION</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
