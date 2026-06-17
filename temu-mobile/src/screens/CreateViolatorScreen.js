import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { createViolator } from "../api/client";
import Input from "../components/Input";
import Button from "../components/Button";
import Select from "../components/Select";
import { Ionicons } from "@expo/vector-icons";

const CreateViolatorScreen = ({ navigation, route }) => {
  const { onViolatorCreated } = route.params || {};
  const [loading, setLoading] = useState(false);
  const [showBirthdayPicker, setShowBirthdayPicker] = useState(false);
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);

  const [formData, setFormData] = useState({
    firstname: "",
    middlename: "",
    lastname: "",
    license: "",
    expiry: new Date(),
    birthday: new Date(),
    height: "",
    gender: "Male",
    prof_non_prof: "Professional",
    nationality: "Filipino",
    weight: "",
    restriction: "",
  });

  // ✅ Helper function to format date to YYYY-MM-DD for MySQL
  const formatDateToSQL = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const genderOptions = [
    { label: "Male", value: "Male" },
    { label: "Female", value: "Female" },
    { label: "Other", value: "Other" },
  ];

  const licenseTypeOptions = [
    { label: "Professional", value: "Professional" },
    { label: "Non-Professional", value: "Non-Professional" },
  ];

  const handleSubmit = async () => {
    if (!formData.firstname || !formData.lastname || !formData.license) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      // ✅ Format dates before sending to API
      const dataToSend = {
        ...formData,
        expiry: formatDateToSQL(formData.expiry),
        birthday: formatDateToSQL(formData.birthday),
      };

      console.log("Sending data:", dataToSend); // Debug log

      const response = await createViolator(dataToSend);

      Alert.alert("Success", "Violator created successfully!", [
        {
          text: "OK",
          onPress: () => {
            if (onViolatorCreated) {
              onViolatorCreated(response.data.violator);
            }
            navigation.goBack();
          },
        },
      ]);
    } catch (error) {
      console.error("Error:", error.response?.data);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to create violator",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Create New Violator</Text>
        <Text style={styles.subtitle}>Enter driver's license information</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.sectionTitle}>Personal Information</Text>

        <Input
          label="First Name *"
          placeholder="Enter first name"
          value={formData.firstname}
          onChangeText={(text) => setFormData({ ...formData, firstname: text })}
        />

        <Input
          label="Middle Name"
          placeholder="Enter middle name (optional)"
          value={formData.middlename}
          onChangeText={(text) =>
            setFormData({ ...formData, middlename: text })
          }
        />

        <Input
          label="Last Name *"
          placeholder="Enter last name"
          value={formData.lastname}
          onChangeText={(text) => setFormData({ ...formData, lastname: text })}
        />

        <Select
          label="Gender"
          value={formData.gender}
          onSelect={(value) => setFormData({ ...formData, gender: value })}
          options={genderOptions}
        />

        <Input
          label="Height (cm)"
          placeholder="e.g., 170"
          value={formData.height}
          onChangeText={(text) => setFormData({ ...formData, height: text })}
          keyboardType="numeric"
        />

        <Input
          label="Weight (kg)"
          placeholder="e.g., 65"
          value={formData.weight}
          onChangeText={(text) => setFormData({ ...formData, weight: text })}
          keyboardType="numeric"
        />

        <Input
          label="Nationality"
          placeholder="Nationality"
          value={formData.nationality}
          onChangeText={(text) =>
            setFormData({ ...formData, nationality: text })
          }
        />

        <Text style={styles.sectionTitle}>License Information</Text>

        <Input
          label="License Number *"
          placeholder="Enter license number"
          value={formData.license}
          onChangeText={(text) => setFormData({ ...formData, license: text })}
          autoCapitalize="characters"
        />

        <Select
          label="License Type"
          value={formData.prof_non_prof}
          onSelect={(value) =>
            setFormData({ ...formData, prof_non_prof: value })
          }
          options={licenseTypeOptions}
        />

        <Input
          label="Restriction Code"
          placeholder="e.g., A, B, B1, B2"
          value={formData.restriction}
          onChangeText={(text) =>
            setFormData({ ...formData, restriction: text })
          }
          autoCapitalize="characters"
        />

        <Text style={styles.label}>Birthday *</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowBirthdayPicker(true)}
        >
          <Ionicons name="calendar-outline" size={20} color="#6b7280" />
          <Text style={styles.dateText}>
            {formData.birthday.toLocaleDateString()}
          </Text>
        </TouchableOpacity>

        {showBirthdayPicker && (
          <DateTimePicker
            value={formData.birthday}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowBirthdayPicker(false);
              if (selectedDate)
                setFormData({ ...formData, birthday: selectedDate });
            }}
          />
        )}

        <Text style={styles.label}>License Expiry *</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowExpiryPicker(true)}
        >
          <Ionicons name="calendar-outline" size={20} color="#6b7280" />
          <Text style={styles.dateText}>
            {formData.expiry.toLocaleDateString()}
          </Text>
        </TouchableOpacity>

        {showExpiryPicker && (
          <DateTimePicker
            value={formData.expiry}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowExpiryPicker(false);
              if (selectedDate)
                setFormData({ ...formData, expiry: selectedDate });
            }}
          />
        )}
      </View>

      <Button
        title="Create Violator"
        onPress={handleSubmit}
        loading={loading}
        style={styles.submitButton}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 4,
  },
  form: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginTop: 8,
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 6,
    color: "#374151",
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#ffffff",
    marginBottom: 16,
  },
  dateText: {
    fontSize: 16,
    color: "#1f2937",
  },
  submitButton: {
    marginHorizontal: 20,
    marginBottom: 40,
  },
});

export default CreateViolatorScreen;
