import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Load an image URL into a base64 data URL for jsPDF embedding
 */
function loadImageAsDataUrl(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function formatPdfAmount(val) {
  const num = parseFloat(val || 0);
  return `INR ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPdfDate(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return String(dateStr);
  }
}

/**
 * Generate and download a clean, 1-page A4 PDF payment receipt
 */
export async function downloadPaymentReceiptPdf({
  company,
  customer,
  subscription,
  items,
  paymentSuccess,
  amount,
  convenienceFee,
  convenienceFeePercent
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // 1. Top Accent Bar
  doc.setFillColor(37, 99, 235); // #2563eb
  doc.rect(0, 0, pageWidth, 4, 'F');

  // 2. Company Logo & Header
  let headerY = 14;
  const logoSrc = company?.logo_url || '/logo.png';
  const logoImg = await loadImageAsDataUrl(logoSrc);
  let textStartX = margin;

  if (logoImg?.dataUrl) {
    const targetH = 11;
    const ratio = logoImg.width / (logoImg.height || 1);
    const targetW = Math.min(36, targetH * ratio);
    doc.addImage(logoImg.dataUrl, 'PNG', margin, headerY, targetW, targetH);
    textStartX = margin + targetW + 4;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(company?.name || 'Online Consultancy Services', textStartX, headerY + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const contactLine = [company?.support_email || 'support@ocsindia.net', company?.support_phone]
    .filter(Boolean)
    .join('  |  ');
  doc.text(contactLine, textStartX, headerY + 9.5);

  // Right Header: Receipt Title + PAID Pill
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('PAYMENT RECEIPT', pageWidth - margin, headerY + 4, { align: 'right' });

  // Green PAID badge
  doc.setFillColor(220, 252, 231);
  doc.setDrawColor(22, 163, 74);
  doc.roundedRect(pageWidth - margin - 18, headerY + 6.5, 18, 6, 1.5, 1.5, 'FD');
  doc.setFontSize(8);
  doc.setTextColor(21, 128, 61);
  doc.text('PAID', pageWidth - margin - 9, headerY + 10.6, { align: 'center' });

  // Divider
  let y = 32;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);

  // 3. Receipt Metadata Row
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Receipt / Payment ID: ${paymentSuccess?.payment_id || 'N/A'}`, margin, y);
  doc.text(`Payment Date: ${formatPdfDate(paymentSuccess?.paid_at || new Date())}`, pageWidth - margin, y, { align: 'right' });

  // 4. Billed To & Subscription Details Boxes
  y += 5;
  const boxGap = 6;
  const boxWidth = (contentWidth - boxGap) / 2;
  const boxHeight = 28;

  // Left Box: Billed To
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, boxWidth, boxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('BILLED TO', margin + 4, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(String(customer?.display_name || 'Customer').slice(0, 38), margin + 4, y + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  let leftLineY = y + 16;
  if (customer?.email) {
    doc.text(String(customer.email).slice(0, 42), margin + 4, leftLineY);
    leftLineY += 4.5;
  }
  if (customer?.phone) {
    doc.text(String(customer.phone), margin + 4, leftLineY);
    leftLineY += 4.5;
  }
  if (customer?.gstin) {
    doc.text(`GSTIN: ${customer.gstin}`, margin + 4, leftLineY);
  }

  // Right Box: Subscription Details
  const rightBoxX = margin + boxWidth + boxGap;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightBoxX, y, boxWidth, boxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('SUBSCRIPTION DETAILS', rightBoxX + 4, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(String(subscription?.domain_name || 'Subscription Renewal').slice(0, 38), rightBoxX + 4, y + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Subscription ID: ${subscription?.sub_id || 'N/A'}`, rightBoxX + 4, y + 16);
  if (paymentSuccess?.new_end_date) {
    doc.text(`Valid Until: ${formatPdfDate(paymentSuccess.new_end_date)}`, rightBoxX + 4, y + 20.5);
  }
  if (paymentSuccess?.payment_method) {
    doc.text(`Payment Method: ${String(paymentSuccess.payment_method).toUpperCase()}`, rightBoxX + 4, y + 25);
  }

  // 5. Line Items Table
  y += boxHeight + 8;
  const tableRows = (items && items.length > 0 ? items : [{ service_name: subscription?.domain_name || 'Subscription Renewal', quantity: 1, rate: subscription?.subtotal || amount, tax_percent: 0, amount: subscription?.subtotal || amount }])
    .map((item) => [
      item.service_name || 'Service Item',
      parseFloat(item.quantity || 1).toFixed(0),
      formatPdfAmount(item.rate),
      `${parseFloat(item.tax_percent || 0).toFixed(2)}%`,
      formatPdfAmount(item.amount)
    ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Service Description', 'Qty', 'Rate', 'Tax %', 'Amount']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [51, 65, 85],
      fontStyle: 'bold',
      fontSize: 8.5,
      lineColor: [226, 232, 240],
      lineWidth: 0.3
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      fontSize: 8.5,
      lineColor: [226, 232, 240],
      lineWidth: 0.3,
      cellPadding: 3
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'center', cellWidth: 16 },
      2: { halign: 'right', cellWidth: 32 },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 34, fontStyle: 'bold' }
    }
  });

  // 6. Totals Summary Box
  let summaryY = (doc.lastAutoTable?.finalY || y + 25) + 8;
  const summaryW = 78;
  const summaryX = pageWidth - margin - summaryW;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  doc.text('Subtotal', summaryX, summaryY);
  doc.setTextColor(15, 23, 42);
  doc.text(formatPdfAmount(subscription?.subtotal), pageWidth - margin, summaryY, { align: 'right' });

  summaryY += 6;
  doc.setTextColor(71, 85, 105);
  doc.text('GST / Tax', summaryX, summaryY);
  doc.setTextColor(15, 23, 42);
  doc.text(formatPdfAmount(subscription?.tax_total), pageWidth - margin, summaryY, { align: 'right' });

  if (parseFloat(convenienceFee || 0) > 0) {
    summaryY += 6;
    doc.setTextColor(71, 85, 105);
    doc.text(`Gateway Fee (${convenienceFeePercent || 2.36}%)`, summaryX, summaryY);
    doc.setTextColor(15, 23, 42);
    doc.text(formatPdfAmount(convenienceFee), pageWidth - margin, summaryY, { align: 'right' });
  }

  summaryY += 4;
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(summaryX - 3, summaryY, summaryW + 3, 10, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('Total Paid', summaryX, summaryY + 6.5);
  doc.text(formatPdfAmount(amount), pageWidth - margin - 2, summaryY + 6.5, { align: 'right' });

  // 7. Clean Single-Page Footer
  const footerY = pageHeight - 18;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 4, pageWidth - margin, footerY - 4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('This is a computer-generated payment receipt and requires no physical signature.', pageWidth / 2, footerY, { align: 'center' });
  doc.text(`© ${new Date().getFullYear()} ${company?.name || 'Online Consultancy Services'}.`, pageWidth / 2, footerY + 4.5, { align: 'center' });

  const safeSubId = (subscription?.sub_id || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`Receipt_${safeSubId}.pdf`);
}
