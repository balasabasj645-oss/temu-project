import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Share,
  Alert,
  Platform,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";
import { Ionicons } from "@expo/vector-icons";
import Button from "./Button";

const QRCodeModal = ({ visible, onClose, ticket }) => {
  const qrRef = useRef();

  if (!ticket) return null;

  // Create URL for ticket details
  // For web view - you'll need to create a public view page
  const ticketUrl = `http://192.168.100.12:5173/public-ticket/${ticket.ticket_number}`;

  // Alternative: Create a deep link to mobile app
  const mobileUrl = `temu://ticket/${ticket.ticket_number}`;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Traffic Ticket #${ticket.ticket_number}\nViolator: ${ticket.violator?.firstname} ${ticket.violator?.lastname}\nViolation: ${ticket.violation?.violation_name}\nFine: ₱${ticket.violation?.fine_amount?.toLocaleString()}\n\nView details: ${ticketUrl}`,
        title: `Ticket ${ticket.ticket_number}`,
      });
    } catch (error) {
      Alert.alert("Error", "Failed to share ticket");
    }
  };

  const handleDownloadQR = async () => {
    try {
      if (!qrRef.current) {
        Alert.alert("Error", "QR code not ready");
        return;
      }

      // Get QR code as SVG data URL
      qrRef.current.toDataURL(async (dataURL) => {
        try {
          // Convert data URL to base64
          const base64Code = dataURL.split(",")[1];
          const fileName = `ticket_${ticket.ticket_number}.png`;
          const filePath = `${FileSystem.documentDirectory}${fileName}`;

          // Write to file system
          await FileSystem.writeAsStringAsync(filePath, base64Code, {
            encoding: FileSystem.EncodingType.Base64,
          });

          // Share the file
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(filePath, {
              mimeType: "image/png",
              dialogTitle: `Ticket ${ticket.ticket_number} QR Code`,
            });
          } else {
            Alert.alert("Error", "Sharing is not available on this device");
          }
        } catch (error) {
          console.error("Download error:", error);
          Alert.alert("Error", "Failed to save QR code");
        }
      });
    } catch (error) {
      console.error("QR download error:", error);
      Alert.alert("Error", "Failed to generate QR code");
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Ticket QR Code</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#1f2937" />
            </TouchableOpacity>
          </View>

          <View style={styles.qrContainer}>
            <QRCode
              getRef={(ref) => (qrRef.current = ref)}
              value={ticketUrl}
              size={250}
              color="#1f2937"
              backgroundColor="#ffffff"
              logoSize={50}
              logoBackgroundColor="transparent"
            />
            <Text style={styles.ticketNumber}>{ticket.ticket_number}</Text>
          </View>

          <View style={styles.ticketInfo}>
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={18} color="#6b7280" />
              <Text style={styles.infoText}>
                {ticket.violator?.firstname} {ticket.violator?.lastname}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="car-outline" size={18} color="#6b7280" />
              <Text style={styles.infoText}>{ticket.vehicle?.platenumber}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="alert-circle-outline" size={18} color="#6b7280" />
              <Text style={styles.infoText}>
                {ticket.violation?.violation_name}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="cash-outline" size={18} color="#6b7280" />
              <Text style={styles.infoText}>
                ₱{ticket.violation?.fine_amount?.toLocaleString()}
              </Text>
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <Button
              title="Share Ticket"
              onPress={handleShare}
              variant="outline"
              style={styles.shareButton}
            />
            <Button
              title="Download QR"
              onPress={handleDownloadQR}
              style={styles.downloadButton}
            />
          </View>

          <Text style={styles.hintText}>
            Scan QR code to view ticket details online
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    width: "90%",
    maxHeight: "90%",
    padding: 20,
    alignItems: "center",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1f2937",
  },
  closeButton: {
    padding: 4,
  },
  qrContainer: {
    alignItems: "center",
    marginBottom: 20,
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  ticketNumber: {
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    color: "#6b7280",
    marginTop: 12,
  },
  ticketInfo: {
    width: "100%",
    backgroundColor: "#f3f4f6",
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  infoText: {
    fontSize: 14,
    color: "#374151",
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginBottom: 12,
  },
  shareButton: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  downloadButton: {
    flex: 1,
    backgroundColor: "#2563eb",
  },
  hintText: {
    fontSize: 12,
    color: "#9ca3af",
    textAlign: "center",
  },
});

export default QRCodeModal;
