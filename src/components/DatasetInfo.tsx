import React from "react";
import { Server, Database, Settings, BarChart2, BookOpen, Layers, ShieldCheck, Download, Code } from "lucide-react";
import { motion } from "motion/react";

export default function DatasetInfo() {
  return (
    <div id="ai_architecture_panel" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-xl max-w-7xl mx-auto my-6 text-slate-300">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
        <div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">AI Engineering Reference</span>
          <h2 className="text-2xl font-bold text-slate-100 tracking-tight mt-1 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-400" />
            Bilingual OCR Pipeline & Deep Learning Architecture
          </h2>
        </div>
        <div className="flex gap-2">
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-medium">
            English Goal: &gt;99%
          </span>
          <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full text-xs font-medium">
            Handwritten Kannada Goal: &gt;95%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Flow of OCR Pipeline */}
        <div className="lg:col-span-2 space-y-8">
          <div>
            <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              1. Modular Production OCR Pipeline
            </h3>
            
            <div className="relative border-l border-slate-800 pl-6 ml-3 space-y-6">
              {/* Step 1 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-slate-900" />
                <h4 className="font-semibold text-slate-200 text-sm">Image Acquisition & Ingestion</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Handles multi-page PDFs, high-res phone snapshots, camera streams, or DOCX image extractions. Normalizes images into canvas matrix objects.
                </p>
              </div>

              {/* Step 2 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-slate-900" />
                <h4 className="font-semibold text-slate-200 text-sm">Visual Enhancement & Preprocessing (OpenCV)</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Applies Bilateral Filtering (denoising), Adaptive Gaussian Thresholding (extracts text from shadows), and Radon/Hough transform-based Deskewing to normalize tilted hand-snaps.
                </p>
              </div>

              {/* Step 3 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-slate-900" />
                <h4 className="font-semibold text-slate-200 text-sm">Layout Analysis & Text Region Detection</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Extracts text regions using DBNet++ or YOLOv8-OBB (Oriented Bounding Boxes). Segregates margins, columns, isolated math formula zones, and headers.
                </p>
              </div>

              {/* Step 4 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-slate-900" />
                <h4 className="font-semibold text-slate-200 text-sm">Line/Word Tokenization & Language Identification</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Segmented lines are routed to a lightweight language classifier. Identifies if the block is solely English, Kannada, or code-switched/mixed.
                </p>
              </div>

              {/* Step 5 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-slate-900" />
                <h4 className="font-semibold text-slate-200 text-sm">Bilingual Vision-Language Recognizer (Gemini/TrOCR)</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Extracts tokens using Vision Transformers (ViT) and Decoders. Recognizes Kannada compound glyphs and complex conjuncts simultaneously with English scripts.
                </p>
              </div>

              {/* Step 6 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-emerald-500 border-4 border-slate-900" />
                <h4 className="font-semibold text-slate-200 text-sm">Strict Format Reconstruction Engine</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Maps the extracted JSON hierarchy (question indices, table arrays, subscripts, and marks) into structured XML definitions compiling to standard Office DOCX files.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <Code className="w-5 h-5 text-indigo-400" />
              2. Modern Deep Learning Models for Kannada OCR
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-slate-200 text-xs uppercase text-indigo-400 tracking-wider mb-2">TrOCR (Transformer OCR)</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Uses an Image Transformer (e.g., ViT) to encode visual details and an autoregressive Text Transformer (e.g., BERT/GPT) to output spelling sequences. It is exceptional for Kannada since the attention heads map directly to sub-consonant conjuncts (Vattulus) that reside below the main line.
                </p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-slate-200 text-xs uppercase text-indigo-400 tracking-wider mb-2">Donut (OCR-Free Document Transcriber)</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  An end-to-end vision-to-text model based on Swin Transformer and mBART. Reconstructs structured question paper outputs (including tables and nested lists) directly from document pixels without needing error-prone word-segmentation bounding boxes.
                </p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-slate-200 text-xs uppercase text-indigo-400 tracking-wider mb-2">GOT-OCR (General OCR Model)</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  A modern unified model combining traditional line reading with page-level layout, formula rendering, and table structural outputs. Offers powerful zero-shot recognition for Indic languages.
                </p>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-slate-200 text-xs uppercase text-indigo-400 tracking-wider mb-2">PaddleOCR / EasyOCR (Bilingual)</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Classic CRNN architectures (CNN feature extractor + Bidirectional LSTM + CTC CTC Loss decoder). Highly efficient for mobile inference, but requires clean segmentation coordinates to resolve Kannada compound vowels.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Training, Augmentation & Dataset Recommendations */}
        <div className="space-y-8">
          {/* Kannada Handwriting Special Challenges */}
          <div className="bg-slate-950 border border-indigo-500/15 rounded-xl p-5 shadow-inner">
            <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-wider mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              Kannada Handwriting Nuances
            </h3>
            <ul className="space-y-3.5 text-xs text-slate-400 leading-relaxed">
              <li>
                <strong className="text-slate-200">Non-Linear Script Topology:</strong>
                <span className="block mt-0.5">Vowel signs (Kagunas) attach on top, bottom, or right. Subscript consonants (ottakkshara) sit completely below the baseline, requiring vertical visual context.</span>
              </li>
              <li>
                <strong className="text-slate-200">Character Overlap:</strong>
                <span className="block mt-0.5">In handwritten documents, the subscripts of line N frequently touch or overlap with the top modifiers of line N+1. Space-based line segmentations often slice these characters in half.</span>
              </li>
              <li>
                <strong className="text-slate-200">Stroke Variabilities:</strong>
                <span className="block mt-0.5">Vowels like 'ಋ' (rru) or compound forms can easily degrade under faint scanning or tilt, necessitating contextual attention-based decoding.</span>
              </li>
            </ul>
          </div>

          {/* Dataset Suggestions */}
          <div>
            <h3 className="text-md font-semibold text-slate-200 mb-3 flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-400" />
              Recommended Datasets
            </h3>
            <div className="space-y-3">
              <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                <span className="text-xs font-bold text-slate-200 block">Sanskriti Kannada Handwritten Dataset</span>
                <span className="text-xs text-slate-400 mt-0.5 block">Contains over 50,000 isolated handwritten Kannada characters, vowels, consonants, and numerals.</span>
              </div>
              <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                <span className="text-xs font-bold text-slate-200 block">IIIT-H Indic OCR Dataset</span>
                <span className="text-xs text-slate-400 mt-0.5 block">Standard corpus with both printed and scanned Kannada, containing mixed languages and academic exam materials.</span>
              </div>
              <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800">
                <span className="text-xs font-bold text-slate-200 block">IndicOCR (HuggingFace)</span>
                <span className="text-xs text-slate-400 mt-0.5 block">A collection of multilingual printed and handwritten sentences from governmental, mathematical, and linguistic domains.</span>
              </div>
            </div>
          </div>

          {/* Augmentation & Training Pipeline */}
          <div>
            <h3 className="text-md font-semibold text-slate-200 mb-3 flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-400" />
              Fine-Tuning Strategy
            </h3>
            <ul className="space-y-3.5 text-xs text-slate-400 leading-relaxed">
              <li>
                <strong className="text-slate-300 block">Elastic Deformation & Shear:</strong>
                Simulates natural variations in writing speed, pen angles, and pressure styles.
              </li>
              <li>
                <strong className="text-slate-300 block">Shadow & Bleed Simulation:</strong>
                Augments images with artificial lighting gradients and backside ink bleeding to harden the model against mobile-phone capture artifacts.
              </li>
              <li>
                <strong className="text-slate-300 block">CTC (Connectionist Temporal) Loss:</strong>
                Required when alignment coordinates are unmapped. Integrates well with LSTMs to evaluate character sequence probabilities.
              </li>
              <li>
                <strong className="text-slate-300 block">CER & WER Evaluation:</strong>
                CER (Character Error Rate) must be kept below 5% for Kannada and 1% for English. WER (Word Error Rate) targets a maximum of 10% on mixed documents.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
