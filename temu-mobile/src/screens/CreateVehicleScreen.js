import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { createVehicle } from "../api/client";
import Input from "../components/Input";
import Button from "../components/Button";

const CreateVehicleScreen = ({ navigation, route }) => {
  const { onVehicleCreated } = route.params || {};
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    platenumber: "",
    owner: "",
    address: "",
    make: "",
    model: "",
    color: "",
    marking: "",
  });

  const handleSubmit = async () => {
    if (!formData.platenumber || !formData.owner) {
      Alert.alert("Error", "Please fill in plate number and owner name");
      return;
    }

    setLoading(true);
    try {
      // ✅ No date formatting needed for vehicles
      const response = await createVehicle(formData);

      Alert.alert("Success", "Vehicle created successfully!", [
        {
          text: "OK",
          onPress: () => {
            if (onVehicleCreated) {
              onVehicleCreated(response.data.vehicle);
            }
            navigation.goBack();
          },
        },
      ]);
    } catch (error) {
      console.error("Error:", error.response?.data);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to create vehicle",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Create New Vehicle</Text>
        <Text style={styles.subtitle}>Register vehicle information</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.sectionTitle}>Vehicle Information</Text>

        <Input
          label="Plate Number *"
          placeholder="e.g., ABC-1234"
          value={formData.platenumber}
          onChangeText={(text) =>
            setFormData({ ...formData, platenumber: text.toUpperCase() })
          }
          autoCapitalize="characters"
        />

        <Input
          label="Owner Name *"
          placeholder="Full name of vehicle owner"
          value={formData.owner}
          onChangeText={(text) => setFormData({ ...formData, owner: text })}
        />

        <Input
          label="Owner Address"
          placeholder="Address of vehicle owner"
          value={formData.address}
          onChangeText={(text) => setFormData({ ...formData, address: text })}
          multiline
        />

        <Text style={styles.sectionTitle}>Vehicle Details</Text>

        <Input
          label="Make (Brand)"
          placeholder="e.g., Toyota, Honda, Mitsubishi"
          value={formData.make}
          onChangeText={(text) => setFormData({ ...formData, make: text })}
        />

        <Input
          label="Model"
          placeholder="e.g., Vios, Civic, Montero"
          value={formData.model}
          onChangeText={(text) => setFormData({ ...formData, model: text })}
        />

        <Input
          label="Color"
          placeholder="e.g., Red, Black, White"
          value={formData.color}
          onChangeText={(text) => setFormData({ ...formData, color: text })}
        />

        <Input
          label="Markings (Optional)"
          placeholder="Special markings or stickers"
          value={formData.marking}
          onChangeText={(text) => setFormData({ ...formData, marking: text })}
        />
      </View>

      <Button
        title="Create Vehicle"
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
  submitButton: {
    marginHorizontal: 20,
    marginBottom: 40,
  },
});

export default CreateVehicleScreen;
