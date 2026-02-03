import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { Card, Button, IconButton, Divider, Modal, Portal } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

// ===== DATA STRUCTURES =====
class BillItem {
  constructor(masala, form, grams, amount, rate_per_kg) {
    this.masala = masala;
    this.form = form;
    this.grams = grams;
    this.amount = amount;
    this.rate_per_kg = rate_per_kg;
  }
}

// ===== RATE CARD =====
const MASALA_RATES = {
  "Dhaniya": {"Raw": 170, "Ground": 200},
  "Haldi": {"Raw": 240, "Ground": 260},
  "Lal Mirch": {"Raw": 250, "Ground": 280},
  "Jeera": {"Raw": 300, "Ground": 320},
  "All in One Masala": {"Ground": 280},
  "Dhaniya Mix": {"Ground": 250},
  "Garam Masala": {"Ground": 900},
  "kali Mirch": {"Raw": 1000},
  "Dalchini": {"Raw": 400},
  "Badi Elaichi": {"Raw": 2400},
  "Laung": {"Raw": 1000},
  "Choti Elaichi": {"Raw": 4000},
};

export default function MasalaBillingApp() {
  // State variables
  const [selectedMasala, setSelectedMasala] = useState("Dhaniya");
  const [selectedForm, setSelectedForm] = useState("Ground");
  const [availableForms, setAvailableForms] = useState([]);
  const [grams, setGrams] = useState("");
  const [amount, setAmount] = useState("");
  const [rateDisplay, setRateDisplay] = useState("₹0.00/kg");
  const [billItems, setBillItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [billModalVisible, setBillModalVisible] = useState(false);
  const [billSummary, setBillSummary] = useState("");

  // Initialize forms based on selected masala
  useEffect(() => {
    updateForms();
  }, [selectedMasala]);

  // Update forms when masala changes
  const updateForms = () => {
    if (selectedMasala in MASALA_RATES) {
      const forms = Object.keys(MASALA_RATES[selectedMasala]);
      setAvailableForms(forms);
      if (forms.length > 0) {
        setSelectedForm(forms[0]);
        updateRateDisplay(selectedMasala, forms[0]);
      }
    }
  };

  // Update rate display
  const updateRateDisplay = (masala, form) => {
    if (masala in MASALA_RATES && form in MASALA_RATES[masala]) {
      const rate = MASALA_RATES[masala][form];
      setRateDisplay(`₹${rate}/kg`);
    } else {
      setRateDisplay("₹0.00/kg");
    }
  };

  // Handle masala change
  const handleMasalaChange = (masala) => {
    setSelectedMasala(masala);
  };

  // Handle form change
  const handleFormChange = (form) => {
    setSelectedForm(form);
    updateRateDisplay(selectedMasala, form);
  };

  // Clear grams when amount is entered
  const handleGramsChange = (text) => {
    setGrams(text);
    if (text.trim() !== "") {
      setAmount("");
    }
  };

  // Clear amount when grams are entered
  const handleAmountChange = (text) => {
    setAmount(text);
    if (text.trim() !== "") {
      setGrams("");
    }
  };

  // Validate inputs (same logic as Python)
  const validateInputs = () => {
    try {
      const masala = selectedMasala;
      const form = selectedForm;
      const gramsStr = grams.trim();
      const amountStr = amount.trim();

      // Check masala and form
      if (!(masala in MASALA_RATES)) {
        throw new Error("Please select a valid masala");
      }

      if (!(form in MASALA_RATES[masala])) {
        throw new Error(`'${form}' not available for ${masala}`);
      }

      // Check that we have either grams or amount
      if (!gramsStr && !amountStr) {
        throw new Error("Enter either quantity or amount");
      }

      let gramsValue, amountValue, rate;

      // Parse values
      if (gramsStr) {
        gramsValue = parseFloat(gramsStr);
        if (gramsValue <= 0) {
          throw new Error("Quantity must be positive");
        }

        // Calculate amount
        rate = MASALA_RATES[masala][form];
        amountValue = gramsValue * (rate / 1000);

      } else if (amountStr) {
        amountValue = parseFloat(amountStr);
        if (amountValue <= 0) {
          throw new Error("Amount must be positive");
        }

        // Calculate grams
        rate = MASALA_RATES[masala][form];
        gramsValue = (amountValue * 1000) / rate;

        // Recalculate amount with exact grams
        amountValue = gramsValue * (rate / 1000);
      }

      return {
        masala,
        form,
        grams: gramsValue,
        amount: amountValue,
        rate
      };

    } catch (error) {
      Alert.alert("Input Error", error.message);
      return null;
    }
  };

  // Add item to bill
  const addToBill = () => {
    const data = validateInputs();
    if (!data) return;

    // Create bill item
    const item = new BillItem(
      data.masala,
      data.form,
      data.grams,
      data.amount,
      data.rate
    );

    // Add to bill items
    const updatedItems = [...billItems, item];
    setBillItems(updatedItems);

    // Update total
    const newTotal = updatedItems.reduce((sum, item) => sum + item.amount, 0);
    setTotal(newTotal);

    // Clear inputs
    setGrams("");
    setAmount("");
  };

  // Delete selected item
  const deleteItem = (index) => {
    Alert.alert(
      "Confirm Delete",
      "Delete selected item from bill?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            const updatedItems = billItems.filter((_, i) => i !== index);
            setBillItems(updatedItems);
            const newTotal = updatedItems.reduce((sum, item) => sum + item.amount, 0);
            setTotal(newTotal);
          }
        }
      ]
    );
  };

  // Clear all items
  const clearBill = () => {
    if (billItems.length === 0) return;

    Alert.alert(
      "Confirm Clear",
      "Clear all items from bill?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            setBillItems([]);
            setTotal(0);
          }
        }
      ]
    );
  };

  // Generate bill summary
  const generateBill = () => {
    if (billItems.length === 0) {
      Alert.alert("Empty Bill", "No items in the bill");
      return;
    }

    let summary = "=".repeat(40) + "\n";
    summary += "RAWAT MASALA - BILL SUMMARY\n";
    summary += "=".repeat(40) + "\n\n";

    billItems.forEach((item, index) => {
      summary += `${index + 1}. ${item.masala} (${item.form})\n`;
      summary += `   ${item.grams.toFixed(0)}g @ ₹${item.rate_per_kg}/kg\n`;
      summary += `   Amount: ₹${item.amount.toFixed(2)}\n\n`;
    });

    summary += "=".repeat(40) + "\n";
    summary += `TOTAL: ₹${total.toFixed(2)}\n`;
    summary += "=".repeat(40) + "\n\n";
    summary += "Thank you for your purchase! 🛍️";

    setBillSummary(summary);
    setBillModalVisible(true);
  };

  // Save bill to file
  const saveBill = async () => {
    try {
      // Create directory if it doesn't exist
      const billDir = `${FileSystem.documentDirectory}Bill records/`;
      const dirInfo = await FileSystem.getInfoAsync(billDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(billDir, { intermediates: true });
      }

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `masala_bill_${timestamp}.txt`;
      const filePath = `${billDir}${filename}`;

      // Write file
      await FileSystem.writeAsStringAsync(filePath, billSummary);

      Alert.alert(
        "Bill Saved",
        `Bill saved successfully!\n\nFile: ${filename}`,
        [
          { text: "Share", onPress: () => shareBill(filePath) },
          { 
            text: "OK", 
            onPress: () => {
              setBillModalVisible(false);
              clearBill();
            }
          }
        ]
      );

    } catch (error) {
      Alert.alert("Error", `Could not save bill: ${error.message}`);
    }
  };

  // Share bill file
  const shareBill = async (filePath) => {
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing not available on this platform");
        return;
      }

      await Sharing.shareAsync(filePath);
    } catch (error) {
      Alert.alert("Error", `Could not share bill: ${error.message}`);
    }
  };

  // Clear input fields
  const clearInput = () => {
    setGrams("");
    setAmount("");
  };

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <Card style={styles.headerCard}>
        <Card.Content>
          <Text style={styles.headerTitle}>🌶️ Rawat Masala Billing</Text>
          <Text style={styles.headerSubtitle}>Professional Billing System</Text>
        </Card.Content>
      </Card>

      {/* Input Section */}
      <Card style={styles.inputCard}>
        <Card.Title title="Item Details" />
        <Card.Content>
          {/* Masala Selection */}
          <View style={styles.inputRow}>
            <Text style={styles.label}>Masala Type:</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedMasala}
                onValueChange={handleMasalaChange}
                style={styles.picker}
                mode="dropdown"
              >
                {Object.keys(MASALA_RATES).map((masala) => (
                  <Picker.Item key={masala} label={masala} value={masala} />
                ))}
              </Picker>
            </View>
          </View>

          {/* Form Selection */}
          <View style={styles.inputRow}>
            <Text style={styles.label}>Form:</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedForm}
                onValueChange={handleFormChange}
                style={styles.picker}
                mode="dropdown"
                enabled={availableForms.length > 0}
              >
                {availableForms.map((form) => (
                  <Picker.Item key={form} label={form} value={form} />
                ))}
              </Picker>
            </View>
          </View>

          {/* Rate Display */}
          <View style={styles.inputRow}>
            <Text style={styles.label}>Rate:</Text>
            <Text style={styles.rateText}>{rateDisplay}</Text>
          </View>

          {/* Quantity Input */}
          <View style={styles.inputRow}>
            <Text style={styles.label}>Quantity (grams):</Text>
            <TextInput
              style={styles.textInput}
              value={grams}
              onChangeText={handleGramsChange}
              keyboardType="numeric"
              placeholder="Enter grams"
            />
          </View>

          {/* Amount Input */}
          <View style={styles.inputRow}>
            <Text style={styles.label}>Amount (₹):</Text>
            <TextInput
              style={styles.textInput}
              value={amount}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              placeholder="Enter amount"
            />
          </View>

          {/* Clear Buttons */}
          <View style={styles.buttonRow}>
            <Button
              mode="outlined"
              onPress={() => setGrams("")}
              style={styles.clearButton}
            >
              Clear Quantity
            </Button>
            <Button
              mode="outlined"
              onPress={() => setAmount("")}
              style={styles.clearButton}
            >
              Clear Amount
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Button
          mode="contained"
          onPress={addToBill}
          style={styles.actionButton}
          icon="plus"
        >
          Add to Bill
        </Button>
        <Button
          mode="outlined"
          onPress={clearInput}
          style={styles.actionButton}
          icon="broom"
        >
          Clear Input
        </Button>
      </View>

      {/* Bill Items */}
      <Card style={styles.billCard}>
        <Card.Title title="Current Bill" />
        <Card.Content>
          {billItems.length === 0 ? (
            <Text style={styles.emptyBillText}>No items in bill</Text>
          ) : (
            billItems.map((item, index) => (
              <View key={index}>
                <View style={styles.billItem}>
                  <View style={styles.billItemLeft}>
                    <Text style={styles.billItemNumber}>{index + 1}.</Text>
                    <View>
                      <Text style={styles.billItemName}>{item.masala}</Text>
                      <Text style={styles.billItemForm}>{item.form}</Text>
                    </View>
                  </View>
                  <View style={styles.billItemRight}>
                    <Text style={styles.billItemQty}>{item.grams.toFixed(0)}g</Text>
                    <Text style={styles.billItemAmount}>₹{item.amount.toFixed(2)}</Text>
                    <IconButton
                      icon="delete"
                      size={20}
                      onPress={() => deleteItem(index)}
                      style={styles.deleteButton}
                    />
                  </View>
                </View>
                {index < billItems.length - 1 && <Divider />}
              </View>
            ))
          )}
        </Card.Content>
      </Card>

      {/* Total and Bottom Actions */}
      <View style={styles.bottomSection}>
        <Text style={styles.totalText}>Total: ₹{total.toFixed(2)}</Text>
        <View style={styles.bottomButtons}>
          <Button
            mode="outlined"
            onPress={clearBill}
            style={styles.bottomButton}
            icon="delete-sweep"
          >
            Clear All
          </Button>
          <Button
            mode="contained"
            onPress={generateBill}
            style={styles.bottomButton}
            icon="receipt"
          >
            Generate Bill
          </Button>
        </View>
      </View>

      {/* Bill Modal */}
      <Portal>
        <Modal
          visible={billModalVisible}
          onDismiss={() => setBillModalVisible(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <ScrollView style={styles.modalScrollView}>
            <Text style={styles.modalTitle}>Bill Receipt</Text>
            <Text style={styles.billText}>{billSummary}</Text>
          </ScrollView>
          <View style={styles.modalButtons}>
            <Button
              mode="outlined"
              onPress={() => setBillModalVisible(false)}
              style={styles.modalButton}
            >
              Close
            </Button>
            <Button
              mode="contained"
              onPress={saveBill}
              style={styles.modalButton}
              icon="content-save"
            >
              Save Bill
            </Button>
          </View>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerCard: {
    backgroundColor: '#2c3e50',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#bdc3c7',
    textAlign: 'center',
    marginTop: 4,
  },
  inputCard: {
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    width: 100,
    fontSize: 14,
    fontWeight: '500',
  },
  pickerContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    backgroundColor: 'white',
  },
  picker: {
    height: Platform.OS === 'ios' ? 120 : 50,
  },
  rateText: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'white',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  clearButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  billCard: {
    marginBottom: 16,
  },
  emptyBillText: {
    textAlign: 'center',
    color: '#7f8c8d',
    fontStyle: 'italic',
    padding: 20,
  },
  billItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  billItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  billItemNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 8,
    width: 30,
  },
  billItemName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  billItemForm: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  billItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billItemQty: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 12,
    minWidth: 50,
    textAlign: 'right',
  },
  billItemAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e74c3c',
    minWidth: 80,
    textAlign: 'right',
  },
  deleteButton: {
    margin: 0,
    marginLeft: 8,
  },
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  totalText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#e74c3c',
  },
  bottomButtons: {
    flexDirection: 'row',
  },
  bottomButton: {
    marginLeft: 8,
  },
  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
  },
  modalScrollView: {
    maxHeight: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
    color: '#2c3e50',
  },
  billText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 12,
    lineHeight: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    marginHorizontal: 4,
  },
});