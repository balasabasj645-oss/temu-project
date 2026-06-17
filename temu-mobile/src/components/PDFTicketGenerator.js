import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform, Alert } from "react-native";
import * as FileSystem from "expo-file-system";

export const generateAndSharePDF = async (ticket) => {
  if (!ticket) {
    Alert.alert("Error", "No ticket data available");
    return;
  }

  // Create HTML content for the ticket
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Traffic Violation Ticket - ${ticket.ticket_number}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Helvetica', Arial, sans-serif;
          background: #f0f0f0;
          padding: 20px;
        }
        .ticket {
          max-width: 800px;
          margin: 0 auto;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          overflow: hidden;
        }
        .header {
          background: #1e40af;
          color: white;
          padding: 20px;
          text-align: center;
        }
        .header h1 {
          font-size: 24px;
          margin-bottom: 5px;
        }
        .header p {
          font-size: 14px;
          opacity: 0.9;
        }
        .content {
          padding: 20px;
        }
        .ticket-number {
          text-align: center;
          padding: 15px;
          background: #f3f4f6;
          border-radius: 8px;
          margin-bottom: 20px;
        }
        .ticket-number .label {
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 5px;
        }
        .ticket-number .number {
          font-size: 24px;
          font-weight: bold;
          font-family: monospace;
          color: #1f2937;
        }
        .status {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: bold;
          margin-top: 8px;
        }
        .status-issued { background: #fef3c7; color: #d97706; }
        .status-paid { background: #d1fae5; color: #059669; }
        .section {
          margin-bottom: 20px;
          padding-bottom: 15px;
          border-bottom: 1px solid #e5e7eb;
        }
        .section-title {
          font-size: 16px;
          font-weight: bold;
          color: #1f2937;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 10px;
          padding: 5px 0;
        }
        .info-label {
          font-size: 14px;
          color: #6b7280;
          font-weight: 500;
        }
        .info-value {
          font-size: 14px;
          color: #1f2937;
          font-weight: 500;
          text-align: right;
        }
        .fine {
          color: #dc2626;
          font-size: 18px;
          font-weight: bold;
        }
        .footer {
          background: #f9fafb;
          padding: 15px;
          text-align: center;
          border-top: 1px solid #e5e7eb;
        }
        .footer p {
          font-size: 12px;
          color: #6b7280;
        }
        .qr-placeholder {
          text-align: center;
          margin-top: 20px;
          padding: 20px;
          background: #f3f4f6;
          border-radius: 8px;
        }
        .qr-placeholder p {
          font-size: 12px;
          color: #6b7280;
        }
      </style>
    </head>
    <body>
      <div class="ticket">
        <div class="header">
          <h1>🚦 TRAFFIC VIOLATION TICKET</h1>
          <p>Traffic Enforcement and Management Unit (TEMU)</p>
          <p>El Salvador City</p>
        </div>
        
        <div class="content">
          <div class="ticket-number">
            <div class="label">TICKET NUMBER</div>
            <div class="number">${ticket.ticket_number}</div>
            <div class="status status-${ticket.status}">${ticket.status.toUpperCase()}</div>
          </div>

          <div class="section">
            <div class="section-title">👤 VIOLATOR INFORMATION</div>
            <div class="info-row">
              <span class="info-label">Full Name:</span>
              <span class="info-value">${ticket.violator?.firstname} ${ticket.violator?.middlename || ""} ${ticket.violator?.lastname}</span>
            </div>
            <div class="info-row">
              <span class="info-label">License Number:</span>
              <span class="info-value">${ticket.violator?.license}</span>
            </div>
            <div class="info-row">
              <span class="info-label">License Expiry:</span>
              <span class="info-value">${new Date(ticket.violator?.expiry).toLocaleDateString()}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">🚗 VEHICLE INFORMATION</div>
            <div class="info-row">
              <span class="info-label">Plate Number:</span>
              <span class="info-value">${ticket.vehicle?.platenumber}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Owner:</span>
              <span class="info-value">${ticket.vehicle?.owner}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Make & Model:</span>
              <span class="info-value">${ticket.vehicle?.make || "N/A"} ${ticket.vehicle?.model || ""}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">⚠️ VIOLATION DETAILS</div>
            <div class="info-row">
              <span class="info-label">Violation:</span>
              <span class="info-value">${ticket.violation?.violation_name}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Fine Amount:</span>
              <span class="info-value fine">₱${ticket.violation?.fine_amount?.toLocaleString()}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Location:</span>
              <span class="info-value">${ticket.location}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Date & Time:</span>
              <span class="info-value">${new Date(ticket.violation_datetime).toLocaleString()}</span>
            </div>
            ${
              ticket.remarks
                ? `
            <div class="info-row">
              <span class="info-label">Remarks:</span>
              <span class="info-value">${ticket.remarks}</span>
            </div>
            `
                : ""
            }
          </div>

          <div class="section">
            <div class="section-title">👮 ENFORCER INFORMATION</div>
            <div class="info-row">
              <span class="info-label">Enforcer:</span>
              <span class="info-value">${ticket.enforcer?.firstname} ${ticket.enforcer?.lastname}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Email:</span>
              <span class="info-value">${ticket.enforcer?.email}</span>
            </div>
          </div>

          <div class="qr-placeholder">
            <p>📱 Scan QR code on mobile app to view online</p>
            <p style="font-size: 10px; margin-top: 8px;">Official receipt of Traffic Enforcement and Management Unit</p>
          </div>
        </div>

        <div class="footer">
          <p>This is an official traffic violation ticket issued by TEMU El Salvador City</p>
          <p>For inquiries, please contact the TEMU office</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    // Generate PDF
    const { uri } = await Print.printToFileAsync({
      html: htmlContent,
      base64: false,
    });

    // Share the PDF
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: `Ticket ${ticket.ticket_number}`,
        UTI: "com.adobe.pdf",
      });
    } else {
      Alert.alert("Error", "Sharing is not available on this device");
    }
  } catch (error) {
    console.error("PDF generation error:", error);
    Alert.alert("Error", "Failed to generate PDF ticket");
  }
};
