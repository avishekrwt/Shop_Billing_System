import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import MasalaBillingApp from './src/screens/MasalaBillingApp';

export default function App() {
  return (
    <PaperProvider>
      <SafeAreaView style={styles.container}>
        <MasalaBillingApp />
      </SafeAreaView>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
});