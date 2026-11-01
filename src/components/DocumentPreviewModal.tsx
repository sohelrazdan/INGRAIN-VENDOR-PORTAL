import React from 'react';
import { VendorAttachment } from '../types';
import { X, Download, FileText, ExternalLink, FileCheck } from 'lucide-react';

interface DocumentPreviewModalProps {
  attachment: VendorAttachment | null;
  vendorName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  attachment,
  vendorName,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !attachment) return null;

  const isPdf = attachment.fileName.toLowerCase().endsWith('.pdf') || attachment.fileType.includes('pdf');
  const fileUrl = attachment.fileUrl || attachment.dataUrl;

  const handleDownload = () => {
    if (attachment.dataUrl) {
      const a = document.createElement('a');
      a.href = attachment.dataUrl;
      a.download = attachment.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (attachment.fileUrl) {
      const a = document.createElement('a');
      a.href = attachment.fileUrl;
      a.download = attachment.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      // Fallback text download for seed records if raw buffer isn't on disk
      const blob = new Blob([`Company Profile / Catalogue: ${attachment.fileName}\nVendor: ${vendorName}`], {
        type: 'text/plain',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.fileName.replace(/\.pdf$/i, '.txt');
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#34383B]/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#34383B] text-white p-4 sm:p-5 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#FF7900] flex items-center justify-center text-white flex-shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                {attachment.fileName}
              </h3>
              <p className="text-xs text-gray-300 truncate">
                Company Profile & Product Catalogue • {vendorName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#FF7900] hover:bg-[#e66d00] rounded-lg transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            {fileUrl && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-200 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                title="Open in new window"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>New Tab</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors ml-1"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer Body */}
        <div className="flex-1 bg-gray-100 overflow-y-auto flex items-center justify-center min-h-[400px]">
          {fileUrl && isPdf ? (
            <iframe
              src={fileUrl}
              title={attachment.fileName}
              className="w-full h-full min-h-[550px] border-none"
            />
          ) : (
            <div className="p-8 sm:p-12 text-center max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center mx-auto mb-4 text-[#FF7900]">
                <FileText className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-[#34383B] mb-1">
                {attachment.fileName}
              </h4>
              <p className="text-xs text-gray-500 mb-6">
                {(attachment.fileSize / (1024 * 1024)).toFixed(2)} MB • {attachment.fileType || 'Document'}
              </p>

              <div className="bg-white p-4 rounded-xl border border-gray-200 text-left text-xs text-gray-600 space-y-2 mb-6">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-400">Vendor:</span>
                  <span className="font-semibold text-[#34383B]">{vendorName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-400">Document Type:</span>
                  <span className="font-semibold text-[#34383B]">Company Profile / Product Catalogue</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-400">File Format:</span>
                  <span className="font-semibold text-[#34383B] uppercase">
                    {attachment.fileName.split('.').pop() || 'PDF'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF7900] hover:bg-[#e66d00] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Document</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-white border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <span>File: <strong className="text-gray-700">{attachment.fileName}</strong></span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold text-[#34383B] bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
