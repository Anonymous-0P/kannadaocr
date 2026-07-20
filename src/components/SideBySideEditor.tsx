import React, { useState } from "react";
import { OCRPageResult, OCRBlock } from "../types";
import { 
  FileText, Download, RotateCcw, Plus, Trash, ArrowUp, ArrowDown, 
  HelpCircle, AlertTriangle, Languages, Grid, Percent, HelpCircle as QuestionIcon, PlusCircle, Trash2
} from "lucide-react";
import { motion } from "motion/react";
import { apiUrl } from "../api";

interface SideBySideEditorProps {
  page: OCRPageResult;
  onPageChange: (updatedPage: OCRPageResult) => void;
  onBack: () => void;
}

export default function SideBySideEditor({ page, onPageChange, onBack }: SideBySideEditorProps) {
  const [zoom, setZoom] = useState<number>(100);
  const [downloading, setDownloading] = useState<string | null>(null);

  // Update a single block's values
  const handleBlockChange = (blockId: string, updatedFields: Partial<OCRBlock>) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId) {
        const nextBlock = { ...block, ...updatedFields };
        // If changing block type away from table, clean up tableData
        if (updatedFields.type && updatedFields.type !== "table") {
          delete nextBlock.tableData;
        }
        // If changing block type to table, initialize tableData
        if (updatedFields.type === "table" && !nextBlock.tableData) {
          nextBlock.tableData = [["Header 1", "Header 2"], ["Row 1 Col 1", "Row 1 Col 2"]];
        }
        return nextBlock;
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Reorder blocks: Up
  const moveBlockUp = (index: number) => {
    if (index === 0) return;
    const nextBlocks = [...page.blocks];
    const temp = nextBlocks[index];
    nextBlocks[index] = nextBlocks[index - 1];
    nextBlocks[index - 1] = temp;
    onPageChange({ ...page, blocks: nextBlocks });
  };

  // Reorder blocks: Down
  const moveBlockDown = (index: number) => {
    if (index === page.blocks.length - 1) return;
    const nextBlocks = [...page.blocks];
    const temp = nextBlocks[index];
    nextBlocks[index] = nextBlocks[index + 1];
    nextBlocks[index + 1] = temp;
    onPageChange({ ...page, blocks: nextBlocks });
  };

  // Delete a block
  const deleteBlock = (blockId: string) => {
    const nextBlocks = page.blocks.filter((b) => b.id !== blockId);
    onPageChange({ ...page, blocks: nextBlocks });
  };

  // Insert block
  const insertBlock = (index: number) => {
    const newBlock: OCRBlock = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: "paragraph",
      content: "New transcribing section...",
      language: "english",
      confidence: 100,
      uncertainWords: [],
      indentationLevel: 0,
    };
    const nextBlocks = [...page.blocks];
    nextBlocks.splice(index + 1, 0, newBlock);
    onPageChange({ ...page, blocks: nextBlocks });
  };

  // Edit Table Cell
  const handleCellChange = (blockId: string, rowIndex: number, colIndex: number, newValue: string) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId && block.tableData) {
        const nextTableData = block.tableData.map((row, rIdx) => {
          if (rIdx === rowIndex) {
            return row.map((cell, cIdx) => (cIdx === colIndex ? newValue : cell));
          }
          return row;
        });
        return { ...block, tableData: nextTableData };
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Add Table Row
  const addTableRow = (blockId: string) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId && block.tableData) {
        const colsCount = block.tableData[0]?.length || 2;
        const newRow = Array(colsCount).fill("New Cell");
        return { ...block, tableData: [...block.tableData, newRow] };
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Delete Table Row
  const deleteTableRow = (blockId: string, rowIndex: number) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId && block.tableData) {
        if (block.tableData.length <= 1) return block; // Keep at least one row
        const nextTableData = block.tableData.filter((_, idx) => idx !== rowIndex);
        return { ...block, tableData: nextTableData };
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Add Table Column
  const addTableColumn = (blockId: string) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId && block.tableData) {
        const nextTableData = block.tableData.map((row) => [...row, "New Col"]);
        return { ...block, tableData: nextTableData };
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Delete Table Column
  const deleteTableColumn = (blockId: string, colIndex: number) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId && block.tableData) {
        if (block.tableData[0]?.length <= 1) return block; // Keep at least one column
        const nextTableData = block.tableData.map((row) => row.filter((_, idx) => idx !== colIndex));
        return { ...block, tableData: nextTableData };
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Clean uncertainty markup
  const resolveUncertainty = (blockId: string) => {
    const updatedBlocks = page.blocks.map((block) => {
      if (block.id === blockId) {
        // Strip out the [UNCERTAIN: text] markers and preserve only the text inside
        const cleaned = block.content.replace(/\[UNCERTAIN:\s*([^\]]+)\]/g, "$1");
        return { ...block, content: cleaned, uncertainWords: [] };
      }
      return block;
    });
    onPageChange({ ...page, blocks: updatedBlocks });
  };

  // Handle document compilation download
  const handleDownload = async (format: "docx" | "txt" | "json") => {
    setDownloading(format);
    try {
      const response = await fetch(apiUrl(`/api/ocr/download/${format}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocks: page.blocks }),
      });

      if (!response.ok) {
        throw new Error(`Failed to generate ${format.toUpperCase()}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ocr_transcription_${page.pageNumber}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Error compiling document: ${err.message}`);
    } finally {
      setDownloading(null);
    }
  };

  // Count total uncertain tags
  const totalUncertainWords = page.blocks.reduce(
    (count, b) => count + (b.content.match(/\[UNCERTAIN:\s*([^\]]+)\]/g) || []).length,
    0
  );

  return (
    <div id="side_by_side_editor_stage" className="flex flex-col h-screen bg-slate-950 text-slate-200">
      {/* Editor Header */}
      <div id="editor_header" className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 shadow">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-100 transition px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Back to Dashboard
          </button>
          <div className="h-4 w-[1px] bg-slate-800 hidden md:block" />
          <div>
            <h2 className="text-sm font-bold text-slate-100 truncate max-w-xs md:max-w-md">{page.fileName}</h2>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
              <span>Page {page.pageNumber}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Languages className="w-3 h-3 text-indigo-400" />
                Detected: <strong className="text-slate-200">{page.languageDetected}</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Percent className="w-3 h-3 text-indigo-400" />
                Confidence: <strong className="text-slate-200">{page.overallConfidence}%</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Action Hub */}
        <div className="flex items-center gap-2 flex-wrap">
          {totalUncertainWords > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-lg">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>{totalUncertainWords} Handwriting Ambiguities</span>
            </div>
          )}

          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => handleDownload("docx")}
              disabled={downloading !== null}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-800 text-slate-100 rounded-md transition text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              {downloading === "docx" ? "Compiling..." : "Word (.docx)"}
            </button>
            <button
              onClick={() => handleDownload("txt")}
              disabled={downloading !== null}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-800 text-slate-100 rounded-md transition text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              {downloading === "txt" ? "Exporting..." : "Text (.txt)"}
            </button>
            <button
              onClick={() => handleDownload("json")}
              disabled={downloading !== null}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-800 text-slate-100 rounded-md transition text-xs font-semibold"
            >
              <Grid className="w-3.5 h-3.5 text-emerald-400" />
              {downloading === "json" ? "Packaging..." : "JSON"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Split-Pane */}
      <div id="editor_workspace" className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Panel: Document Previewer */}
        <div className="w-full lg:w-1/2 bg-slate-950 border-r border-slate-800 flex flex-col overflow-hidden relative">
          <div className="absolute top-3 left-3 z-10 flex bg-slate-900/90 backdrop-blur border border-slate-700/60 rounded-lg p-1 gap-1 shadow">
            <button
              onClick={() => setZoom(Math.max(zoom - 15, 50))}
              className="px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 rounded font-bold transition"
            >
              -
            </button>
            <span className="text-xs text-slate-300 flex items-center px-2 font-mono">{zoom}%</span>
            <button
              onClick={() => setZoom(Math.min(zoom + 15, 200))}
              className="px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 rounded font-bold transition"
            >
              +
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-950/40 pattern-grid text-center">
            {page.fileDataUrl.startsWith("data:application/pdf") ? (
              <div className="p-8 max-w-sm text-slate-400 border border-slate-800 bg-slate-900 rounded-xl shadow-lg">
                <FileText className="w-12 h-12 text-indigo-400 mx-auto mb-3 animate-pulse" />
                <h4 className="font-semibold text-slate-200 mb-1">Interactive PDF Document Loaded</h4>
                <p className="text-xs">
                  The original multi-page PDF has been parsed successfully by the visual model. Refer to the right panel for fully editable transcriptions.
                </p>
              </div>
            ) : (
              <img
                src={page.fileDataUrl}
                alt="Original scanned document"
                referrerPolicy="no-referrer"
                style={{ width: `${zoom}%` }}
                className="max-w-none origin-center shadow-2xl rounded-lg border border-slate-800 transition-all duration-150 object-contain"
              />
            )}
          </div>
        </div>

        {/* Right Panel: Structured Transcriptions Editor */}
        <div className="w-full lg:w-1/2 bg-slate-900 overflow-y-auto flex flex-col">
          {/* Section banner */}
          <div className="bg-slate-950/60 px-6 py-3 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Document Blocks & Structuring</h4>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Re-order, classify, and repair text</span>
          </div>

          {/* Interactive Block Cards list */}
          <div className="p-6 space-y-4">
            {page.blocks.map((block, index) => {
              const hasUncertain = block.content.includes("[UNCERTAIN:");

              return (
                <div
                  key={block.id}
                  className={`relative bg-slate-950 rounded-xl border transition-all ${
                    hasUncertain
                      ? "border-amber-500/30 shadow-md shadow-amber-500/5 bg-slate-950/80"
                      : "border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {/* Block Metadata / Card Header */}
                  <div className="px-4 py-2 bg-slate-950/90 rounded-t-xl border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Classification Switcher */}
                      <select
                        value={block.type}
                        onChange={(e: any) => handleBlockChange(block.id, { type: e.target.value })}
                        className="bg-slate-850 text-slate-200 border border-slate-700 rounded px-2 py-1 font-semibold text-xs focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="paragraph">Paragraph</option>
                        <option value="heading">Heading 1</option>
                        <option value="subheading">Heading 2</option>
                        <option value="question">Question</option>
                        <option value="table">Table</option>
                        <option value="equation">Math / Equation</option>
                      </select>

                      {/* Indentation control */}
                      <div className="flex items-center gap-1 border border-slate-700 bg-slate-850 rounded px-1.5 py-0.5 text-slate-400">
                        <span className="text-[10px]">Indent:</span>
                        <button
                          onClick={() =>
                            handleBlockChange(block.id, {
                              indentationLevel: Math.max((block.indentationLevel || 0) - 1, 0),
                            })
                          }
                          className="hover:text-slate-100 font-bold px-1"
                        >
                          -
                        </button>
                        <span className="font-mono text-[10px] text-slate-200 font-bold">
                          {block.indentationLevel || 0}
                        </span>
                        <button
                          onClick={() =>
                            handleBlockChange(block.id, {
                              indentationLevel: (block.indentationLevel || 0) + 1,
                            })
                          }
                          className="hover:text-slate-100 font-bold px-1"
                        >
                          +
                        </button>
                      </div>

                      {/* Language Marker */}
                      <span className="bg-slate-850 text-slate-300 border border-slate-700 px-2 py-0.5 rounded text-[10px] uppercase font-mono font-semibold">
                        {block.language}
                      </span>
                    </div>

                    {/* Block Controls */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-slate-400 mr-2">{block.confidence}% confidence</span>

                      {/* Move Up */}
                      <button
                        onClick={() => moveBlockUp(index)}
                        disabled={index === 0}
                        title="Move Block Up"
                        className="p-1 rounded text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30 transition"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>

                      {/* Move Down */}
                      <button
                        onClick={() => moveBlockDown(index)}
                        disabled={index === page.blocks.length - 1}
                        title="Move Block Down"
                        className="p-1 rounded text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-30 transition"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => deleteBlock(block.id)}
                        title="Delete Block"
                        className="p-1 rounded text-slate-400 hover:bg-rose-900/40 hover:text-rose-400 transition ml-1"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Block Content Panel */}
                  <div className="p-4">
                    {/* Question-specific layout fields */}
                    {block.type === "question" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                          <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">
                            Question Num / Prefix
                          </label>
                          <input
                            type="text"
                            value={block.questionNumber || ""}
                            onChange={(e) => handleBlockChange(block.id, { questionNumber: e.target.value })}
                            placeholder="e.g. 1. or 2(a)"
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Marks Details</label>
                          <input
                            type="text"
                            value={block.marks || ""}
                            onChange={(e) => handleBlockChange(block.id, { marks: e.target.value })}
                            placeholder="e.g. [10 Marks] or (5)"
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    )}

                    {/* Table Editing Layout */}
                    {block.type === "table" && block.tableData ? (
                      <div className="space-y-3 bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 uppercase font-bold">
                          <span>Structured Grid Cells</span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => addTableColumn(block.id)}
                              className="text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5"
                            >
                              <PlusCircle className="w-3 h-3" /> Column
                            </button>
                            <button
                              onClick={() => addTableRow(block.id)}
                              className="text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5"
                            >
                              <PlusCircle className="w-3 h-3" /> Row
                            </button>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse border border-slate-800 text-xs">
                            <tbody>
                              {block.tableData.map((rowCells, rIdx) => (
                                <tr key={rIdx} className="border-b border-slate-800">
                                  {rowCells.map((cellText, cIdx) => (
                                    <td key={cIdx} className="border-r border-slate-800 p-1 min-w-[100px]">
                                      <input
                                        type="text"
                                        value={cellText}
                                        onChange={(e) => handleCellChange(block.id, rIdx, cIdx, e.target.value)}
                                        className="w-full bg-slate-950 text-xs text-slate-100 p-1 rounded border-none focus:ring-1 focus:ring-indigo-500"
                                      />
                                    </td>
                                  ))}
                                  <td className="p-1 w-6 text-center">
                                    <button
                                      onClick={() => deleteTableRow(block.id, rIdx)}
                                      title="Delete Row"
                                      className="text-slate-500 hover:text-rose-400"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Column deleter bar */}
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 flex-wrap">
                          <span>Delete Col:</span>
                          {block.tableData[0]?.map((_, colIdx) => (
                            <button
                              key={colIdx}
                              onClick={() => deleteTableColumn(block.id, colIdx)}
                              className="px-1.5 py-0.5 bg-slate-850 hover:bg-rose-950 hover:text-rose-400 rounded border border-slate-700"
                            >
                              C{colIdx + 1}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      // Main text textarea editor
                      <div className="space-y-2">
                        <textarea
                          rows={Math.max(2, Math.ceil(block.content.length / 80))}
                          value={block.content}
                          onChange={(e) => handleBlockChange(block.id, { content: e.target.value })}
                          placeholder="Transcribed text line..."
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 leading-relaxed font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />

                        {/* Uncertainty Resolution helper banner */}
                        {hasUncertain && (
                          <div className="flex items-center justify-between gap-2 p-2 bg-amber-500/5 border border-amber-500/15 text-amber-400 rounded-lg text-xs">
                            <span className="flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                              Highlight: Double-check the text inside yellow tags in your output document.
                            </span>
                            <button
                              onClick={() => resolveUncertainty(block.id)}
                              className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold px-2 py-1 rounded text-[10px] uppercase tracking-wider shadow transition"
                            >
                              Resolve
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Row insertion trigger */}
                  <div className="absolute left-1/2 -bottom-3.5 -translate-x-1/2 opacity-0 hover:opacity-100 focus-within:opacity-100 transition duration-150 z-10">
                    <button
                      onClick={() => insertBlock(index)}
                      className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-full shadow-lg border border-indigo-400/40 uppercase tracking-wider"
                    >
                      <Plus className="w-3 h-3" /> Insert Block
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Empty fallback */}
          {page.blocks.length === 0 && (
            <div className="text-center p-12 text-slate-500">
              <HelpCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-semibold">No elements transcribed</p>
              <button
                onClick={() => insertBlock(-1)}
                className="mt-3 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-lg transition"
              >
                Create First Block
              </button>
            </div>
          )}

          {/* Spacer */}
          <div className="h-16" />
        </div>
      </div>
    </div>
  );
}
