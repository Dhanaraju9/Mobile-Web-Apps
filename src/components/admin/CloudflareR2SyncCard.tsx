import React, { useEffect, useState } from 'react';
import { CloudUpload, FileJson, Image as ImageIcon, FileText, RefreshCw, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import { Question } from '../../types';
import {
  ContentVersionRecord,
  fetchContentVersionFromFirestore,
} from '../../services/firestoreService';
import {
  getCloudflareWorkerUrl,
  publishMcqBundleToCloudflare,
  uploadImageAssetToCloudflare,
  uploadPrivatePdfToCloudflare,
} from '../../services/cloudflareService';

interface CloudflareR2SyncCardProps {
  appId: string;
  appName: string;
  questions: Question[];
}

export const CloudflareR2SyncCard: React.FC<CloudflareR2SyncCardProps> = ({
  appId,
  appName,
  questions,
}) => {
  const [liveVersion, setLiveVersion] = useState<ContentVersionRecord | null>(null);
  const [loadingVersion, setLoadingVersion] = useState(false);
  const [publishingMcq, setPublishingMcq] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [lastUploadedResult, setLastUploadedResult] = useState<{ label: string; value: string } | null>(null);

  const workerUrl = getCloudflareWorkerUrl();

  const loadLiveVersion = async () => {
    if (!appId) return;
    setLoadingVersion(true);
    try {
      const record = await fetchContentVersionFromFirestore(appId);
      setLiveVersion(record);
    } catch {
      // Ignore if unauthenticated or no version doc exists yet
    } finally {
      setLoadingVersion(false);
    }
  };

  useEffect(() => {
    loadLiveVersion();
  }, [appId]);

  const handlePublishMcqBundle = async () => {
    setFeedback(null);
    setPublishingMcq(true);
    try {
      const appQuestions = questions.filter((q) => !q.appId || q.appId === appId);
      const { upload, versionRecord } = await publishMcqBundleToCloudflare({
        appId,
        questions: appQuestions,
        notes: notes.trim() || `Published ${appQuestions.length} MCQs for ${appName}`,
      });
      if (versionRecord) {
        setLiveVersion(versionRecord);
      }
      setNotes('');
      setLastUploadedResult({ label: 'MCQ JSON CDN URL', value: upload.url });
      setFeedback({
        type: 'success',
        message: `Published v${versionRecord?.version ?? 1} (${appQuestions.length} MCQs) to Cloudflare R2 and updated Firestore live version.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Could not publish MCQ bundle. Verify your Cloudflare Worker is deployed and you are signed in as Admin.',
      });
    } finally {
      setPublishingMcq(false);
    }
  };

  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setUploadingAsset(true);
    try {
      const res = await uploadImageAssetToCloudflare(file, `posters/${appId}`);
      setLastUploadedResult({ label: 'Public Image URL', value: res.url });
      setFeedback({
        type: 'success',
        message: `Uploaded image to exam-public-assets (${res.key}).`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Image upload to Cloudflare R2 failed.',
      });
    } finally {
      setUploadingAsset(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setUploadingPdf(true);
    try {
      const res = await uploadPrivatePdfToCloudflare(file, appId);
      setLastUploadedResult({ label: 'Private PDF Key', value: res.key });
      setFeedback({
        type: 'success',
        message: `Uploaded private PDF to exam-private-documents (${res.key}).`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Private PDF upload to Cloudflare R2 failed.',
      });
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleCopyValue = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setFeedback({ type: 'success', message: 'Copied to clipboard.' });
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const appQuestionCount = questions.filter((q) => !q.appId || q.appId === appId).length;

  return (
    <div className="bg-gradient-to-br from-[#F4F6FF] via-[#F7F2FF] to-[#FFF6EA] text-indigo-950 p-6 sm:p-8 rounded-3xl border border-amber-200/85 shadow-xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-amber-200/75 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="p-3.5 bg-gradient-to-r from-amber-500 to-indigo-600 rounded-2xl text-white shadow-md">
            <CloudUpload className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-indigo-950 tracking-tight">
              Cloudflare R2 &amp; Live Content Version Sync
            </h3>
            <p className="text-xs text-indigo-900/80 font-medium">
              Publish MCQ JSON bundles, poster images, and private study PDFs via{' '}
              <span className="font-mono text-indigo-700 font-bold">{workerUrl}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadLiveVersion}
          disabled={loadingVersion}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F4F6FF] hover:bg-[#E7ECFF] border border-indigo-300/80 text-indigo-950 text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingVersion ? 'animate-spin' : ''}`} />
          <span>Refresh Live Version</span>
        </button>
      </div>

      {/* Current Live Version Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#ECF3FF] to-[#F3ECFF] border border-indigo-300/80">
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
            Live Firestore Version
          </div>
          <div className="text-xl font-black text-indigo-950 mt-1">
            {liveVersion ? `v${liveVersion.version}` : 'Not published yet'}
          </div>
          <div className="text-[11px] text-indigo-700 mt-0.5 truncate">
            {liveVersion?.mcqJsonKey || `App ID: ${appId}`}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#EEF2FF]/85 border border-indigo-200/80">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Ready to Publish MCQs
          </div>
          <div className="text-xl font-black text-emerald-950 mt-1">
            {appQuestionCount.toLocaleString()} Questions
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Target R2: exam-mcq-content
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFF3D8]/75 border border-amber-300/80">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            R2 Storage Buckets
          </div>
          <div className="text-xs font-bold text-amber-950 mt-1.5 space-y-0.5">
            <div>Public Assets: exam-public-assets</div>
            <div>Private PDFs: exam-private-documents</div>
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Publish MCQ JSON Bundle */}
        <div className="lg:col-span-1 p-4 rounded-2xl bg-[#F1F3FF]/90 border border-indigo-200/80 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-black text-indigo-950">
              <FileJson className="w-4 h-4 text-indigo-600" />
              <span>Publish MCQ JSON Bundle</span>
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional release note (e.g. Updated Polity MCQs)"
              maxLength={200}
              className="w-full px-3 py-2 text-xs rounded-xl border border-indigo-200/90 bg-[#F5F4FF] text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={handlePublishMcqBundle}
            disabled={publishingMcq || appQuestionCount === 0}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 disabled:opacity-50 text-white text-xs font-black transition-all cursor-pointer"
          >
            {publishingMcq ? 'Publishing to R2 & Firestore...' : `Publish v${(liveVersion?.version || 0) + 1} to R2`}
          </button>
        </div>

        {/* Upload Image / Poster */}
        <div className="p-4 rounded-2xl bg-[#EEF2FF]/90 border border-indigo-200/90 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-black text-indigo-950">
              <ImageIcon className="w-4 h-4 text-indigo-600" />
              <span>Upload Poster / Image</span>
            </div>
            <p className="text-[11px] text-indigo-900/75">
              Uploads JPEG, PNG, or WebP to <span className="font-mono font-bold">exam-public-assets</span> (max 10 MB).
            </p>
          </div>
          <label className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 text-white text-xs font-black text-center transition-all cursor-pointer">
            {uploadingAsset ? 'Uploading Image...' : 'Choose Image File'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleAssetUpload}
              disabled={uploadingAsset}
              className="hidden"
            />
          </label>
        </div>

        {/* Upload Private PDF */}
        <div className="p-4 rounded-2xl bg-[#F4F6FF]/95 border border-amber-200/85 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-black text-indigo-950">
              <FileText className="w-4 h-4 text-amber-600" />
              <span>Upload Private Study PDF</span>
            </div>
            <p className="text-[11px] text-indigo-900/75">
              Uploads PDF to <span className="font-mono font-bold">exam-private-documents</span> (Firebase Auth required to read).
            </p>
          </div>
          <label className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 text-white text-xs font-black text-center transition-all cursor-pointer">
            {uploadingPdf ? 'Uploading PDF...' : 'Choose PDF Document'}
            <input
              type="file"
              accept="application/pdf"
              onChange={handlePdfUpload}
              disabled={uploadingPdf}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {lastUploadedResult && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#EEF2FF]/90 border border-indigo-200/80">
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-900/70">
              {lastUploadedResult.label}
            </div>
            <div className="text-xs font-mono font-bold text-indigo-950 truncate">
              {lastUploadedResult.value}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCopyValue(lastUploadedResult.value)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECEBFF] border border-indigo-300 hover:bg-[#E1DFFF] text-xs font-bold text-indigo-950 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-start gap-2.5 p-3.5 rounded-xl text-xs font-bold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
};
