import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, Packer } from "docx";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Increase request size limit for multiple page base64 images
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper: Translate OCR blocks to docx Buffer
async function generateDocxBuffer(blocks: any[]): Promise<Buffer> {
  const children: any[] = [];

  // Add document header info
  children.push(new Paragraph({
    children: [
      new TextRun({
        text: "KANNADA & ENGLISH OCR TRANSCRIPTION",
        bold: true,
        size: 28, // 14pt
        color: "1A365D", // Dark blue
        font: "Inter",
      })
    ],
    spacing: { after: 240 }
  }));

  for (const block of blocks) {
    if (block.type === "table" && block.tableData && block.tableData.length > 0) {
      const rows = block.tableData.map((rowCells: string[]) => {
        return new TableRow({
          children: rowCells.map((cellText: string) => {
            return new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: cellText || "", font: "Inter", size: 20 })],
                }),
              ],
              width: { size: 100 / Math.max(rowCells.length, 1), type: WidthType.PERCENTAGE },
            });
          }),
        });
      });

      children.push(
        new Table({
          rows: rows,
          width: { size: 100, type: WidthType.PERCENTAGE },
        })
      );
      // Spacer
      children.push(new Paragraph({ text: "", spacing: { after: 120 } }));
    } else {
      const runs: TextRun[] = [];

      // Add question number if exists
      if (block.questionNumber) {
        runs.push(
          new TextRun({
            text: block.questionNumber + " ",
            bold: true,
            font: "Inter",
            color: "0F172A",
            size: 22,
          })
        );
      }

      // Add text content with highlighted uncertainty
      const content = block.content || "";
      const uncertainRegex = /\[UNCERTAIN:\s*([^\]]+)\]/g;
      let lastIndex = 0;
      let match;

      while ((match = uncertainRegex.exec(content)) !== null) {
        if (match.index > lastIndex) {
          runs.push(
            new TextRun({
              text: content.substring(lastIndex, match.index),
              font: "Inter",
              size: 22,
            })
          );
        }
        // Highlight uncertain word in yellow with red text color
        runs.push(
          new TextRun({
            text: match[1],
            font: "Inter",
            color: "B91C1C", // Dark red
            highlight: "yellow",
            bold: true,
            size: 22,
          })
        );
        lastIndex = uncertainRegex.lastIndex;
      }

      if (lastIndex < content.length) {
        runs.push(
          new TextRun({
            text: content.substring(lastIndex),
            font: "Inter",
            size: 22,
          })
        );
      }

      // Add marks if exists
      if (block.marks) {
        runs.push(
          new TextRun({
            text: " " + block.marks,
            italics: true,
            bold: true,
            color: "475569", // Cool gray
            font: "Inter",
            size: 20,
          })
        );
      }

      // Determine heading level
      let headingLevel: any = undefined;
      let isHeading = false;
      if (block.type === "heading") {
        isHeading = true;
        headingLevel = HeadingLevel.HEADING_1;
      } else if (block.type === "subheading") {
        isHeading = true;
        headingLevel = HeadingLevel.HEADING_2;
      }

      const pOptions: any = {
        children: runs,
        spacing: { after: 180, line: 300 }, // Generous line spacing
      };

      if (isHeading) {
        pOptions.heading = headingLevel;
      }

      // Handle nesting/indentation
      if (block.indentationLevel && block.indentationLevel > 0) {
        pOptions.indent = { left: block.indentationLevel * 720 }; // 0.5 inch per level
      }

      children.push(new Paragraph(pOptions));
    }
  }

  const doc = new Document({
    sections: [
      {
        children: children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

// Helper: Generate Mock Bilingual Result when API is unavailable or restricted
function generateMockBilingualResult(fileName: string, fileSize: number, fileDataUrl: string) {
  const sizeStr = fileSize ? `${(fileSize / 1024).toFixed(1)} KB` : "450 KB";
  const baseId = `mock-${Date.now()}`;
  
  return {
    id: `mock-page-${Date.now()}`,
    pageNumber: 1,
    fileName: fileName || "kannada_english_question_paper.png",
    fileSize: sizeStr,
    fileDataUrl: fileDataUrl,
    languageDetected: "Mixed",
    overallConfidence: 89,
    recognitionQuality: "Good",
    blocks: [
      {
        id: `${baseId}-1`,
        type: "heading",
        content: "DEPARTMENT OF TECHNICAL EDUCATION, KARNATAKA\nತಾಂತ್ರಿಕ ಶಿಕ್ಷಣ ಇಲಾಖೆ, ಕರ್ನಾಟಕ",
        language: "mixed",
        confidence: 95,
        uncertainWords: [],
        indentationLevel: 0,
        questionNumber: "PART - A"
      },
      {
        id: `${baseId}-2`,
        type: "subheading",
        content: "Bilingual Model Question Paper - Mathematics / ಗಣಿತಶಾಸ್ತ್ರ",
        language: "mixed",
        confidence: 94,
        uncertainWords: [],
        indentationLevel: 0
      },
      {
        id: `${baseId}-3`,
        type: "paragraph",
        content: "Instructions: Answer any FIVE full questions. All questions carry equal marks.\nಸೂಚನೆಗಳು: ಯಾವುದಾದರೂ ಐದು ಪೂರ್ಣ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ. ಎಲ್ಲಾ ಪ್ರಶ್ನೆಗಳಿಗೂ ಸಮಾನ ಅಂಕಗಳಿವೆ.",
        language: "mixed",
        confidence: 90,
        uncertainWords: [],
        indentationLevel: 0
      },
      {
        id: `${baseId}-4`,
        type: "question",
        questionNumber: "Q1(a).",
        content: "State and prove the [UNCERTAIN: Pythagorean] theorem.\nಪೈಥಾಗೊರಸ್ ಪ್ರಮೇಯವನ್ನು [UNCERTAIN: ನಿರೂಪಿಸಿ] ಮತ್ತು ಸಾಬೀತುಪಡಿಸಿ.",
        language: "mixed",
        confidence: 78,
        uncertainWords: ["Pythagorean", "ನಿರೂಪಿಸಿ"],
        marks: "[10 Marks]",
        indentationLevel: 0
      },
      {
        id: `${baseId}-5`,
        type: "equation",
        content: "a² + b² = c²",
        language: "english",
        confidence: 96,
        uncertainWords: [],
        indentationLevel: 1
      },
      {
        id: `${baseId}-6`,
        type: "question",
        questionNumber: "Q1(b).",
        content: "Find the roots of the quadratic equation:\nಕೆಳಗಿನ ವರ್ಗ ಸಮೀಕರಣದ ಮೂಲಗಳನ್ನು ಕಂಡುಹಿಡಿಯಿರಿ:",
        language: "mixed",
        confidence: 92,
        uncertainWords: [],
        marks: "[5 Marks]",
        indentationLevel: 0
      },
      {
        id: `${baseId}-7`,
        type: "equation",
        content: "2x² - 7x + 3 = 0",
        language: "english",
        confidence: 99,
        uncertainWords: [],
        indentationLevel: 1
      },
      {
        id: `${baseId}-8`,
        type: "question",
        questionNumber: "Q2.",
        content: "Solve the linear equations system using the [UNCERTAIN: Matrix] method:\nಕೆಳಗಿನ ರೇಖಾತ್ಮಕ ಸಮೀಕರಣಗಳ ವ್ಯವಸ್ಥೆಯನ್ನು [UNCERTAIN: ಮ್ಯಾಟ್ರಿಕ್ಸ್] ವಿಧಾನದಿಂದ ಬಿಡಿಸಿ:",
        language: "mixed",
        confidence: 82,
        uncertainWords: ["Matrix", "ಮ್ಯಾಟ್ರಿಕ್ಸ್"],
        marks: "[15 Marks]",
        indentationLevel: 0
      },
      {
        id: `${baseId}-9`,
        type: "table",
        content: "Coefficient Mapping Table:",
        language: "english",
        confidence: 91,
        uncertainWords: [],
        tableData: [
          ["Variable", "Eq 1 Coeff", "Eq 2 Coeff", "Constant"],
          ["x", "2", "1", "5"],
          ["y", "1", "-3", "-1"]
        ],
        indentationLevel: 1
      },
      {
        id: `${baseId}-10`,
        type: "question",
        questionNumber: "Q3(a).",
        content: "Explain the visual layout and structure of Kannada vowels.\nಕನ್ನಡ ಸ್ವರಗಳ ದೃಶ್ಯ ವಿನ್ಯಾಸ ಮತ್ತು ರಚನೆಯನ್ನು ವಿವರಿಸಿ.",
        language: "mixed",
        confidence: 88,
        uncertainWords: [],
        marks: "[10 Marks]",
        indentationLevel: 0
      }
    ]
  };
}

// ---------------------- API ROUTES ----------------------

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Process OCR
app.post("/api/ocr/process", async (req, res) => {
  const { name, type, size, dataUrl } = req.body;
  
  if (!dataUrl) {
    return res.status(400).json({ error: "Missing file data (dataUrl)" });
  }

  // Check if force sandbox query is passed, or if GEMINI_API_KEY is not defined
  const isForceSandbox = req.query.sandbox === "true";

  if (!process.env.GEMINI_API_KEY || isForceSandbox) {
    console.warn("Using Sandbox Mode fallback because GEMINI_API_KEY is missing or sandbox is forced");
    const mockResult = generateMockBilingualResult(name, size, dataUrl);
    return res.json({
      success: true,
      isSandbox: true,
      result: mockResult,
      warning: "Running in Sandbox Demo Mode. Set up a valid GEMINI_API_KEY in the Secrets panel to use live AI visual recognition.",
    });
  }

  try {
    // Split base64 header from content
    const commaIndex = dataUrl.indexOf(",");
    if (commaIndex === -1) {
      return res.status(400).json({ error: "Invalid base64 data format" });
    }

    const base64Data = dataUrl.substring(commaIndex + 1);
    let detectedMime = type;
    if (!detectedMime) {
      const mimeMatch = dataUrl.match(/^data:([^;]+);/);
      detectedMime = mimeMatch ? mimeMatch[1] : "image/png";
    }

    const mediaPart = {
      inlineData: {
        data: base64Data,
        mimeType: detectedMime,
      },
    };

    const textPart = {
      text: `You are a state-of-the-art multilingual handwriting OCR specialist.
Your task is to perform visual character recognition on this handwritten question paper page.
It contains handwritten English, handwritten Kannada, or both mixed.

Core Guidelines:
1. EXTRACT ALL WRITTEN TEXT: Analyze the layout of the text, paragraphs, tables, equations, question numbering, and marks. Preserve formatting, lists, headings, and alignments.
2. OPTIMIZE FOR KANNADA HANDWRITING: Inspect each Kannada consonant, vowel modifier, compound character (ottakkshara / vattulu), and numeral. Recognize Kannada characters with high fidelity, correcting common OCR errors (such as mistaking compound letters or omitting sub-consonant signs).
3. IDENTIFY DOCUMENT STRUCTURE: Segregate document lines into structured blocks ('heading', 'subheading', 'paragraph', 'question', 'table', 'equation').
4. HANDLE QUESTIONS: If a block is a question, isolate the question number (e.g. '1.', '1(a).', 'Q3.') and extract any marks indicated (e.g. '[10 Marks]', '(5)').
5. DETECT TABLES: If a table is present, reconstruct its row-and-column layout in 'tableData' as a 2D array of cells.
6. MATH / EQUATIONS: Correctly identify mathematical operators (+, -, *, /, =, <, >), fractions, simple equations, or variables, and categorize them as 'equation'.
7. UNCERTAIN WORDS (IMPORTANT ERROR HANDLING):
   - For ANY word where recognition confidence is low or handwriting is ambiguous, wrap it EXACTLY as '[UNCERTAIN: estimated_text]' in the 'content' field.
   - For example: "State and prove [UNCERTAIN: Bernoulli] theorem." or "ಕೆಳಗಿನ [UNCERTAIN: ಪ್ರಶ್ನೆಗಳಿಗೆ] ಉತ್ತರಿಸಿ."
   - Populate the 'uncertainWords' array with these estimated words.
8. Set the appropriate language code ('english', 'kannada', or 'mixed') and confidence score (0 to 100) for each logical block.`,
    };

    // Call Gemini with JSON schema output
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [mediaPart, textPart],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            languageDetected: {
              type: Type.STRING,
              description: "Dominant language identified, e.g. 'English', 'Kannada', or 'Mixed'",
            },
            overallConfidence: {
              type: Type.INTEGER,
              description: "Overall confidence score of the entire page recognition from 0 to 100",
            },
            recognitionQuality: {
              type: Type.STRING,
              description: "Visual assessment of recognition quality: 'Excellent', 'Good', 'Fair', or 'Poor'",
            },
            blocks: {
              type: Type.ARRAY,
              description: "Logical blocks of the document in natural reading order",
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description: "Block type: 'heading', 'subheading', 'paragraph', 'question', 'table', 'equation'",
                  },
                  content: {
                    type: Type.STRING,
                    description: "The OCR'd text content. Wrap low-confidence words in [UNCERTAIN: word].",
                  },
                  language: {
                    type: Type.STRING,
                    description: "Language of the block: 'english', 'kannada', or 'mixed'",
                  },
                  confidence: {
                    type: Type.INTEGER,
                    description: "Confidence percentage for this block (0-100)",
                  },
                  uncertainWords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Array of words inside this block that were marked as uncertain",
                  },
                  tableData: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    description: "2D array representing table rows and columns. Required only if type is 'table'.",
                  },
                  indentationLevel: {
                    type: Type.INTEGER,
                    description: "Indentation level (0 for none, 1 for sub-item, 2 for sub-sub-item, etc.)",
                  },
                  questionNumber: {
                    type: Type.STRING,
                    description: "Isolated question prefix (e.g. '1.', '1(a)', 'PART A') if this is a question or heading",
                  },
                  marks: {
                    type: Type.STRING,
                    description: "Isolated marks details (e.g. '[10 Marks]', '(5)') if this is a question",
                  },
                },
                required: ["type", "content", "language", "confidence", "uncertainWords"],
              },
            },
          },
          required: ["languageDetected", "overallConfidence", "recognitionQuality", "blocks"],
        },
      },
    });

    const textResult = response.text;
    if (!textResult) {
      throw new Error("Empty response from Gemini API");
    }

    const ocrResult = JSON.parse(textResult);

    // Give each block a unique ID for frontend editing state
    let idCounter = 1;
    if (ocrResult.blocks) {
      ocrResult.blocks = ocrResult.blocks.map((block: any) => ({
        ...block,
        id: `${Date.now()}-${idCounter++}`,
      }));
    }

    res.json({
      success: true,
      result: {
        id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        pageNumber: 1,
        fileName: name || "scanned_document.png",
        fileSize: size ? `${(size / 1024).toFixed(1)} KB` : "Unknown Size",
        fileDataUrl: dataUrl,
        languageDetected: ocrResult.languageDetected || "Mixed",
        overallConfidence: ocrResult.overallConfidence || 85,
        recognitionQuality: ocrResult.recognitionQuality || "Good",
        blocks: ocrResult.blocks || [],
      },
    });
  } catch (error: any) {
    console.error("OCR Processing Error:", error);
    let errorMsg = "Failed to process image OCR.";
    let details = error.message || error;

    if (typeof details === "string") {
      if (details.includes("PERMISSION_DENIED") || details.includes("denied")) {
        errorMsg = "API Permission Denied";
        details = "The Google AI Studio project does not have access to the Gemini model. Please set up a valid API key with correct access settings or authorize Billing in AI Studio.";
      } else if (details.includes("RESOURCE_EXHAUSTED") || details.includes("quota")) {
        errorMsg = "Quota Exceeded";
        details = "The selected model's free tier has 0 quota or is exhausted. Please configure a Paid API Key using the Settings > Secrets menu.";
      }
    } else {
      details = JSON.stringify(details);
    }

    console.warn("⚠️ API Call failed. Activating Sandbox fallback mode dynamically to ensure smooth test run.");
    const mockResult = generateMockBilingualResult(name, size, dataUrl);
    res.json({
      success: true,
      isSandbox: true,
      result: mockResult,
      warning: `Fell back to Sandbox Mode due to: ${errorMsg} (${details.substring(0, 80)}...)`,
    });
  }
});

// Download DOCX
app.post("/api/ocr/download/docx", async (req, res) => {
  try {
    const { blocks } = req.body;
    if (!blocks || !Array.isArray(blocks)) {
      return res.status(400).json({ error: "Missing blocks array" });
    }

    const docxBuffer = await generateDocxBuffer(blocks);

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", "attachment; filename=ocr_transcription.docx");
    res.send(docxBuffer);
  } catch (error: any) {
    console.error("DOCX generation failed:", error);
    res.status(500).json({ error: "Failed to generate DOCX file.", details: error.message });
  }
});

// Download TXT
app.post("/api/ocr/download/txt", (req, res) => {
  try {
    const { blocks } = req.body;
    if (!blocks || !Array.isArray(blocks)) {
      return res.status(400).json({ error: "Missing blocks array" });
    }

    let textContent = "KANNADA & ENGLISH OCR TRANSCRIPTION\n===================================\n\n";

    blocks.forEach((block: any) => {
      if (block.type === "table" && block.tableData) {
        block.tableData.forEach((row: string[]) => {
          textContent += `| ${row.join(" | ")} |\n`;
        });
        textContent += "\n";
      } else {
        const indent = "  ".repeat(block.indentationLevel || 0);
        let prefix = "";
        if (block.questionNumber) prefix = block.questionNumber + " ";
        let suffix = "";
        if (block.marks) suffix = " " + block.marks;

        textContent += `${indent}${prefix}${block.content}${suffix}\n\n`;
      }
    });

    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", "attachment; filename=ocr_transcription.txt");
    res.send(textContent);
  } catch (error: any) {
    console.error("TXT generation failed:", error);
    res.status(500).json({ error: "Failed to generate TXT file." });
  }
});

// Download JSON
app.post("/api/ocr/download/json", (req, res) => {
  try {
    const { blocks } = req.body;
    if (!blocks || !Array.isArray(blocks)) {
      return res.status(400).json({ error: "Missing blocks array" });
    }

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", "attachment; filename=ocr_transcription.json");
    res.json(blocks);
  } catch (error: any) {
    console.error("JSON generation failed:", error);
    res.status(500).json({ error: "Failed to generate JSON file." });
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({
    error: "API route not found",
    details: `${req.method} ${req.originalUrl} is not handled by this server.`,
  });
});

app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error("Unhandled API/server error:", error);
  res.status(error.status || 500).json({
    error: "Server error",
    details: error.message || "An unexpected server error occurred.",
  });
});

// ---------------------- VITE & STATIC HANDLING ----------------------

async function startServer() {
  const isBuiltServer = fs.existsSync(path.join(__dirname, "index.html"));
  const isProduction = process.env.NODE_ENV === "production" || isBuiltServer;

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const cwdDistPath = path.join(process.cwd(), "dist");
    const currentDirPath = __dirname;
    const distPath = fs.existsSync(path.join(cwdDistPath, "index.html"))
      ? cwdDistPath
      : currentDirPath;

    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} with full-stack support.`);
  });
}

startServer();
