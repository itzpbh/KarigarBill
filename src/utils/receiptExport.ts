import QRCode from 'qrcode';
import type { Invoice, TechnicianProfile } from '../types';
import { formatBillTime, formatINR } from './storage';

export function buildUpiDeepLink(invoice: Invoice, profile: TechnicianProfile): string {
  const pa = encodeURIComponent(profile.upiId.trim() || 'venkat.karigar@upi');
  const pn = encodeURIComponent(profile.shopName.trim() || 'KarigarBill');
  const am = invoice.totalAmount.toFixed(2);
  const tn = encodeURIComponent(`Bill ${invoice.invoiceNumber} ${invoice.customerName}`);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function buildWhatsAppShareUrl(
  invoice: Invoice,
  profile: TechnicianProfile,
  phoneInput: string
): string {
  const digits = phoneInput.replace(/\D/g, '');
  let targetPhone = '';
  if (digits.length === 10) {
    targetPhone = `91${digits}`;
  } else if (digits.length >= 11) {
    targetPhone = digits;
  }

  const itemLines = invoice.items
    .map((item, idx) =>
      item.amount
        ? `${idx + 1}. ${item.description}: ${formatINR(item.amount)}`
        : `${idx + 1}. ${item.description}`
    )
    .join('\n');

  const upiLink = buildUpiDeepLink(invoice, profile);
  const statusLine = invoice.status === 'paid' ? 'Status: PAID' : 'Status: Pending Payment';

  const message = [
    `*${profile.shopName}* (${profile.trade})`,
    `Receipt ${invoice.invoiceNumber} | ${formatBillTime(invoice.createdAt)}`,
    ``,
    `Customer: ${invoice.customerName}`,
    itemLines,
    ``,
    `*Total: ${formatINR(invoice.totalAmount)}*`,
    statusLine,
    ``,
    invoice.status === 'paid'
      ? `Thank you for your payment.`
      : `Pay via UPI (${profile.upiId}):\n${upiLink}`,
  ].join('\n');

  const encoded = encodeURIComponent(message);
  return targetPhone
    ? `https://wa.me/${targetPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export async function downloadReceiptPng(
  invoice: Invoice,
  profile: TechnicianProfile
): Promise<void> {
  const width = 800;
  const padX = 56;
  const contentW = width - padX * 2;

  // Measure height dynamically based on line items
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return;

  mCtx.font = '500 24px Manrope, sans-serif';
  let itemsHeight = 0;
  const wrappedItems = invoice.items.map((item) => {
    const lines = wrapCanvasText(mCtx, item.description, item.amount ? contentW - 160 : contentW);
    const blockH = Math.max(40, lines.length * 32 + 16);
    itemsHeight += blockH;
    return { item, lines, blockH };
  });

  const qrSize = 240;
  const height = 430 + itemsHeight + (invoice.status === 'paid' ? 210 : qrSize + 240);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Crisp off-white backdrop + white receipt card
  ctx.fillStyle = '#F6F7F5';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, width - 56, height - 56, 24);
  ctx.fill();
  ctx.stroke();

  let y = 92;

  // Header: Shop Name + Status tag
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 34px Manrope, sans-serif';
  ctx.fillText(profile.shopName, padX, y);

  const statusText = invoice.status === 'paid' ? 'PAID' : 'PENDING';
  ctx.font = '700 20px Manrope, sans-serif';
  const statusWidth = ctx.measureText(statusText).width + 32;
  ctx.fillStyle = invoice.status === 'paid' ? '#ECFDF5' : '#FEF3C7';
  ctx.beginPath();
  ctx.roundRect(width - padX - statusWidth, y - 28, statusWidth, 38, 8);
  ctx.fill();
  ctx.fillStyle = invoice.status === 'paid' ? '#047857' : '#B45309';
  ctx.fillText(statusText, width - padX - statusWidth + 16, y - 3);

  y += 34;
  ctx.fillStyle = '#475569';
  ctx.font = '500 22px Manrope, sans-serif';
  ctx.fillText(`${profile.trade}  ·  ${invoice.invoiceNumber}  ·  ${formatBillTime(invoice.createdAt)}`, padX, y);

  // Divider
  y += 28;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();

  // Customer block
  y += 42;
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px Manrope, sans-serif';
  ctx.fillText('Customer', padX, y);

  y += 36;
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 28px Manrope, sans-serif';
  ctx.fillText(invoice.customerName, padX, y);

  // Items header
  y += 46;
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px Manrope, sans-serif';
  ctx.fillText('Work details', padX, y);

  y += 20;
  for (const row of wrappedItems) {
    y += 30;
    ctx.fillStyle = '#0F172A';
    ctx.font = '500 24px Manrope, sans-serif';
    row.lines.forEach((line, idx) => {
      ctx.fillText(line, padX, y + idx * 32);
    });

    if (row.item.amount) {
      const amtStr = formatINR(row.item.amount);
      ctx.font = '600 24px "Geist Mono", monospace';
      const amtW = ctx.measureText(amtStr).width;
      ctx.fillText(amtStr, width - padX - amtW, y);
    }

    y += (row.lines.length - 1) * 32 + 16;
  }

  // Total box
  y += 22;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(padX, y, contentW, 84, 16);
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 22px Manrope, sans-serif';
  ctx.fillText('Total amount', padX + 28, y + 50);

  const totalStr = formatINR(invoice.totalAmount);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 36px "Geist Mono", monospace';
  const totalW = ctx.measureText(totalStr).width;
  ctx.fillText(totalStr, width - padX - 28 - totalW, y + 54);

  y += 116;

  if (invoice.status === 'paid') {
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.roundRect(padX, y, contentW, 96, 16);
    ctx.fill();
    ctx.fillStyle = '#047857';
    ctx.font = '700 26px Manrope, sans-serif';
    ctx.fillText('Payment verified', padX + 28, y + 44);
    ctx.fillStyle = '#065F46';
    ctx.font = '500 20px Manrope, sans-serif';
    ctx.fillText(`Received via UPI (${profile.upiId})`, padX + 28, y + 76);
  } else {
    const upiLink = buildUpiDeepLink(invoice, profile);
    const qrDataUrl = await QRCode.toDataURL(upiLink, {
      width: qrSize,
      margin: 1,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    });

    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const qrX = (width - qrSize) / 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(qrX - 16, y, qrSize + 32, qrSize + 32, 16);
        ctx.fill();
        ctx.stroke();

        ctx.drawImage(img, qrX, y + 16, qrSize, qrSize);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = qrDataUrl;
    });

    y += qrSize + 64;
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 22px Manrope, sans-serif';
    const scanText = 'Scan with GPay, PhonePe, or Paytm';
    const scanW = ctx.measureText(scanText).width;
    ctx.fillText(scanText, (width - scanW) / 2, y);

    y += 34;
    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "Geist Mono", monospace';
    const upiLabel = `UPI ID: ${profile.upiId}`;
    const upiW = ctx.measureText(upiLabel).width;
    ctx.fillText(upiLabel, (width - upiW) / 2, y);
  }

  // Trigger clean file download
  const link = document.createElement('a');
  const safeName = invoice.customerName.replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase();
  link.download = `KarigarBill_${invoice.invoiceNumber.replace(/\s+/g, '_')}_${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
