import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { jsPDF } from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import { PDFDocument } from "pdf-lib";
import { execFileSync } from "child_process";
import { BANK_CONFIG } from "../../data/config.js";

// Register autoTable plugin on jsPDF
applyPlugin(jsPDF);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STATEMENT_PASSWORD = BANK_CONFIG.password;

function getFormattedTimestamps(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const filename = `AccountStatement_${day}-${month}-${year} ${hours}_${minutes}_${seconds}.pdf`;
  const displayDateStr = `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`;
  return { filename, displayDateStr };
}

function formatINR(val) {
  return (
    "INR " +
    Number(val).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function formatINRAmount(val) {
  return Number(val).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function encryptPdfFile(filePath, password) {
  const pyCode = `
import sys
try:
    from pypdf import PdfReader, PdfWriter
except ImportError:
    try:
        from PyPDF2 import PdfReader, PdfWriter
    except ImportError:
        print("MISSING_PYPDF", file=sys.stderr)
        sys.exit(2)

path = sys.argv[1]
pwd = sys.argv[2]

reader = PdfReader(path)
writer = PdfWriter()

for page in reader.pages:
    writer.add_page(page)

if reader.metadata:
    writer.add_metadata(reader.metadata)

writer.encrypt(
    user_password=pwd,
    owner_password=pwd,
    algorithm='AES-128'
)

with open(path, 'wb') as f:
    writer.write(f)
`;

  const pyBins = process.platform === "win32" ? ["python", "py", "python3"] : ["python3", "python"];
  let executed = false;

  for (const bin of pyBins) {
    try {
      execFileSync(bin, ["-c", pyCode, filePath, password]);
      executed = true;
      break;
    } catch (err) {
      const stderr = err.stderr ? err.stderr.toString() : err.message || "";
      if (stderr.includes("MISSING_PYPDF") || stderr.includes("No module named 'pypdf'")) {
        try {
          const tmpPath = `${filePath}.tmp.pdf`;
          fs.copyFileSync(filePath, tmpPath);
          execFileSync("qpdf", ["--encrypt", password, password, "128", "--", tmpPath, filePath]);
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
          return;
        } catch {
          // qpdf not present
        }
        console.warn(
          "\n[WARNING] Python package 'pypdf' is not installed in your Python environment.\n" +
            "To enable password encryption for the statement, install it via:\n" +
            "   sudo apt install -y python3-pypdf\n" +
            "   (or: pip3 install pypdf --break-system-packages)\n" +
            `The statement was saved unencrypted at: ${filePath}\n`,
        );
        return;
      }
      continue;
    }
  }

  if (!executed) {
    console.warn(
      `\n[WARNING] Python executable not found or inaccessible for encryption.\n` +
        `The statement was saved unencrypted at: ${filePath}\n`,
    );
  }
}

export async function generateBankPDF() {
  const txnCount = BANK_CONFIG.transactions.length;
  console.log(`\nVerifying transaction count: ${txnCount} transactions found.`);

  if (txnCount !== BANK_CONFIG.expectedTxnCount) {
    throw new Error(
      `Validation Error: Expected exactly ${BANK_CONFIG.expectedTxnCount} transactions, found ${txnCount}`,
    );
  }

  // Load image & font assets
  const logoBase64 = fs.readFileSync(path.join(__dirname, "logo.jpg")).toString("base64");
  const watermarkBase64 = fs.readFileSync(path.join(__dirname, "watermark.jpg")).toString("base64");
  const interRegularBase64 = fs
    .readFileSync(path.join(__dirname, "fonts", "Inter-Regular.ttf"))
    .toString("base64");
  const interBoldBase64 = fs
    .readFileSync(path.join(__dirname, "fonts", "Inter-Bold.ttf"))
    .toString("base64");

  // Financial calculations
  let runningBal = BANK_CONFIG.openingBalance;
  let totalDr = 0;
  let totalCr = 0;

  const processedTransactions = BANK_CONFIG.transactions.map((txn) => {
    totalDr += txn.debit || 0;
    totalCr += txn.credit || 0;
    runningBal = runningBal + (txn.credit || 0) - (txn.debit || 0);
    return { ...txn, balance: runningBal };
  });

  const endingBalance = runningBal;
  const splitCount = BANK_CONFIG.page1ItemCount || 7;
  const page1Txns = processedTransactions.slice(0, splitCount);
  const page2Txns = processedTransactions.slice(splitCount);

  // Initialize jsPDF document (A4 portrait)
  const doc = new jsPDF({
    orientation: "p",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Register embedded Inter font family
  doc.addFileToVFS("Inter-Regular.ttf", interRegularBase64);
  doc.addFont("Inter-Regular.ttf", "Inter", "normal");
  doc.addFileToVFS("Inter-Bold.ttf", interBoldBase64);
  doc.addFont("Inter-Bold.ttf", "Inter", "bold");

  // --- Helpers ---
  function drawWatermark(yOffset = 0) {
    const w = 138;
    const h = w * (1125 / 794);
    const x = (210 - w) / 2;
    const y = (297 - h) / 2 + yOffset;
    try {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.95 }));
      doc.addImage("data:image/jpeg;base64," + watermarkBase64, "JPEG", x, y, w, h);
      doc.restoreGraphicsState();
    } catch {
      doc.addImage("data:image/jpeg;base64," + watermarkBase64, "JPEG", x, y, w, h);
    }
  }

  function drawFooter(pageNum, totalPages) {
    doc.setFont("Inter", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(85, 85, 85);
    doc.text("Indian Bank | |", 12, 289);
    doc.text(`${pageNum}/${totalPages}`, 198, 289, { align: "right" });
  }

  // Shared table styles (12mm L/R margins -> 186mm content width)
  const TABLE_STYLES = {
    theme: "plain",
    styles: {
      font: "Inter",
      fontSize: 8.5,
      textColor: [17, 17, 17],
      cellPadding: { top: 3.8, bottom: 3.8, left: 1.5, right: 1.5 },
      valign: "top",
      lineColor: [90, 90, 90],
      lineWidth: { bottom: 0.25 },
    },
    headStyles: {
      font: "Inter",
      fontSize: 9.5,
      fontStyle: "bold",
      textColor: [17, 17, 17],
      lineColor: [60, 60, 60],
      lineWidth: { top: 0.35, bottom: 0.35 },
      fillColor: false,
    },
    columnStyles: {
      0: { cellWidth: 26, halign: "left" },
      1: { cellWidth: 72, halign: "left" },
      2: { cellWidth: 28, halign: "center" },
      3: { cellWidth: 28, halign: "center" },
      4: { cellWidth: 32, halign: "right" },
    },
    margin: { left: 12, right: 12 },
  };

  const TABLE_HEAD = [["Date", "Transaction Details", "Debits", "Credits", "Balance"]];

  function txnToRow(t) {
    return [
      t.date,
      t.details,
      t.debit > 0 ? formatINR(t.debit) : "-",
      t.credit > 0 ? formatINR(t.credit) : "-",
      formatINR(t.balance),
    ];
  }

  // ==================== PAGE 1 ====================
  drawWatermark(0);

  // Logo: larger with breathing room
  doc.addImage("data:image/jpeg;base64," + logoBase64, "JPEG", 12, 12, 36.3, 11.6);

  // Title: larger and bolder, centered slightly right of logo
  doc.setFont("Inter", "bold");
  doc.setFontSize(16);
  doc.setTextColor(34, 34, 34);
  doc.text("ACCOUNT STATEMENT", 108, 19, { align: "center" });

  // Subtitle: sits lower with more space beneath title
  doc.setFont("Inter", "normal");
  doc.setFontSize(10);
  doc.setTextColor(34, 34, 34);
  doc.text(`Last ${txnCount} Transactions`, 105, 36, { align: "center" });

  // ACCOUNT DETAILS (left column)
  doc.setFont("Inter", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("ACCOUNT DETAILS", 12, 53);

  const leftDetails = [
    { label: "Account Holder Name", val: BANK_CONFIG.accountDetails.name, bold: true },
    { label: "Account Type", val: BANK_CONFIG.accountDetails.type, bold: false },
    { label: "Account Number", val: BANK_CONFIG.accountDetails.number, bold: false },
    {
      label: "Customer's Address",
      val: BANK_CONFIG.accountDetails.address,
      bold: false,
      multi: true,
    },
    { label: "Branch Name", val: BANK_CONFIG.accountDetails.branch, bold: false },
    { label: "IFSC", val: BANK_CONFIG.accountDetails.ifsc, bold: false },
    { label: "Account Currency", val: BANK_CONFIG.accountDetails.currency, bold: false },
  ];

  let leftY = 61.5;
  for (const item of leftDetails) {
    doc.setFont("Inter", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(34, 34, 34);
    doc.text(item.label, 12, leftY);
    doc.setFont("Inter", item.bold ? "bold" : "normal");
    doc.setTextColor(17, 17, 17);
    if (item.multi) {
      const lines = item.val.split("\n");
      for (let l = 0; l < lines.length; l++) {
        doc.text(lines[l], 52, leftY + l * 4.5);
      }
      leftY += (lines.length - 1) * 4.5 + 6.0;
    } else {
      doc.text(String(item.val), 52, leftY);
      leftY += 6.0;
    }
  }

  // ACCOUNT SUMMARY (right column)
  doc.setFont("Inter", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("ACCOUNT SUMMARY", 108, 53);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(108, 55.5, 198, 55.5);

  let rightY = 62.5;
  const summaryItems = [
    { label: "Opening Balance", val: formatINR(BANK_CONFIG.openingBalance) },
    { label: "Total Credits", val: `+ ${formatINR(totalCr)}` },
    { label: "Total Debits", val: `- ${formatINR(totalDr)}` },
  ];
  for (const item of summaryItems) {
    doc.setFont("Inter", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(34, 34, 34);
    doc.text(item.label, 108, rightY);
    doc.setFont("Inter", "normal");
    doc.setTextColor(17, 17, 17);
    doc.text(item.val, 198, rightY, { align: "right" });
    rightY += 6.0;
  }
  rightY += 7.5;
  doc.setFont("Inter", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(34, 34, 34);
  doc.text("Ending Balance", 108, rightY);
  doc.setFont("Inter", "bold");
  doc.setTextColor(17, 17, 17);
  doc.text(formatINR(endingBalance), 198, rightY, { align: "right" });

  // ACCOUNT ACTIVITY section
  const activityTitleY = Math.max(leftY, rightY) + 10;
  doc.setFont("Inter", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("ACCOUNT ACTIVITY", 12, activityTitleY);

  // Page 1 table: exactly splitCount rows, no auto page-break
  doc.autoTable({
    ...TABLE_STYLES,
    startY: activityTitleY + 3,
    head: TABLE_HEAD,
    body: page1Txns.map(txnToRow),
    pageBreak: "avoid",
  });
  const page1FinalY = doc.lastAutoTable.finalY;

  drawFooter(1, 2);

  // ==================== PAGE 2 ====================
  doc.addPage("a4", "p");
  drawWatermark(12);

  const formattedEndingNum = formatINRAmount(endingBalance);
  const formattedTotalCrNum = formatINRAmount(totalCr);
  const thickBlackRule = { lineColor: [0, 0, 0], lineWidth: { top: 0.4, bottom: 0.4 } };

  const page2Body = [
    ...page2Txns.map(txnToRow),
    [
      {
        content: "Ending Balance",
        colSpan: 2,
        styles: { fontStyle: "bold", fontSize: 9.5, valign: "middle", ...thickBlackRule },
      },
      { content: "", styles: thickBlackRule },
      { content: "", styles: thickBlackRule },
      {
        content: `INR\n${formattedEndingNum}`,
        styles: {
          halign: "right",
          fontStyle: "bold",
          fontSize: 9.5,
          valign: "middle",
          ...thickBlackRule,
        },
      },
    ],
    [
      {
        content: "Total",
        colSpan: 2,
        styles: { fontStyle: "bold", fontSize: 9.5, valign: "middle", ...thickBlackRule },
      },
      {
        content: formatINR(totalDr),
        styles: {
          halign: "center",
          fontStyle: "bold",
          fontSize: 9.5,
          valign: "middle",
          ...thickBlackRule,
        },
      },
      {
        content: `INR\n${formattedTotalCrNum}`,
        styles: {
          halign: "center",
          fontStyle: "bold",
          fontSize: 9.5,
          valign: "middle",
          ...thickBlackRule,
        },
      },
      { content: "", styles: thickBlackRule },
    ],
  ];

  // Page 2 table: remaining rows + Ending Balance + Total
  doc.autoTable({
    ...TABLE_STYLES,
    startY: 12,
    head: TABLE_HEAD,
    body: page2Body,
    pageBreak: "avoid",
  });
  const page2FinalY = doc.lastAutoTable.finalY;

  drawFooter(2, 2);

  // ==================== POST-PROCESSING ====================
  const rawPdfBuffer = Buffer.from(doc.output("arraybuffer"));
  const now = new Date();
  const { filename, displayDateStr } = getFormattedTimestamps(now);
  const outputPath = path.join(__dirname, filename);

  const pdfDoc = await PDFDocument.load(rawPdfBuffer, { updateMetadata: false });
  const creator = BANK_CONFIG.pdfMetadata.creator;
  const producer = BANK_CONFIG.pdfMetadata.producer;

  pdfDoc.setCreator(creator);
  pdfDoc.setProducer(producer);
  pdfDoc.setCreationDate(now);
  pdfDoc.setModificationDate(now);

  const finalPdfBytes = await pdfDoc.save({
    useObjectStreams: false,
    updateMetadata: false,
  });

  fs.writeFileSync(outputPath, finalPdfBytes);
  encryptPdfFile(outputPath, STATEMENT_PASSWORD);

  const stats = fs.statSync(outputPath);

  console.log("========================================");
  console.log(`Bank Statement PDF Generated: ${filename}`);
  console.log(`Size: ${(stats.size / 1024).toFixed(2)} KB (${stats.size} bytes)`);
  console.log(
    `Pages: ${pdfDoc.getPageCount()} (Page1 finalY: ${page1FinalY.toFixed(1)}mm, Page2 finalY: ${page2FinalY.toFixed(1)}mm)`,
  );
  console.log(`Password: ${STATEMENT_PASSWORD} (Protected)`);
  console.log(`Location: ${outputPath}`);
  console.log("----------------------------------------");
  console.log("Metadata:");
  console.log(`  CreationDate: ${displayDateStr}`);
  console.log(`  ModDate:      ${displayDateStr}`);
  console.log(`  Creator:      ${creator}`);
  console.log(`  Producer:     ${producer}`);
  console.log("----------------------------------------");
  console.log("Ledger Summary:");
  console.log(
    `  Opening Balance: INR ${BANK_CONFIG.openingBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
  );
  console.log(
    `  Total Credits:   + INR ${totalCr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
  );
  console.log(
    `  Total Debits:    - INR ${totalDr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
  );
  console.log(
    `  Ending Balance:  INR ${runningBal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
  );
  console.log(`  Total Transactions: ${txnCount}`);
  console.log("========================================\n");

  return { filename, outputPath };
}

// Auto-run if executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateBankPDF().catch((err) => {
    console.error("Error generating Bank PDF:", err);
    process.exit(1);
  });
}
