import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';
import { Ionicons } from '@expo/vector-icons';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
    } else {
      Alert.alert('Login Failed', result.error);
    }
  };

  const fillDemoCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  const demoAccounts = [
    {
      role: 'Enforcer',
      email: 'enforcer.ricardo@temu.gov.ph',
      password: 'password123',
      icon: 'body',
      description: 'Mobile app access',
      bgColor: '#dcfce7',
      iconColor: '#16a34a',
      borderColor: '#bbf7d0',
    },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          {/* Logo / Icon */}
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="traffic-light-outline" size={50} color="#ffffff" />
            </View>
          </View>
          <Text style={styles.title}>TEMU Traffic System</Text>
          <Text style={styles.subtitle}>Traffic Enforcement and Management Unit</Text>
          <Text style={styles.city}>El Salvador City</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="admin@temu.gov.ph"
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={<Ionicons name="mail-outline" size={20} color="#9ca3af" />}
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            leftIcon={<Ionicons name="lock-closed-outline" size={20} color="#9ca3af" />}
          />

          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={loading}
            style={styles.signInButton}
          />
        </View>

        {/* Demo Accounts Section */}
        <View style={styles.demoSection}>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Quick Demo Login</Text>
            <View style={styles.dividerLine} />
          </View>

          <Text style={styles.demoHint}>Tap on any role below to auto-fill credentials</Text>

          <View style={styles.demoGrid}>
            {demoAccounts.map((demo, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.demoCard,
                  { backgroundColor: demo.bgColor, borderColor: demo.borderColor }
                ]}
                onPress={() => fillDemoCredentials(demo.email, demo.password)}
                activeOpacity={0.7}
              >
                <View style={[styles.demoIcon, { backgroundColor: demo.iconColor }]}>
                  <Ionicons name={demo.icon} size={24} color="#ffffff" />
                </View>
                <View style={styles.demoInfo}>
                  <Text style={[styles.demoRole, { color: demo.iconColor }]}>
                    {demo.role}
                  </Text>
                  <Text style={styles.demoDescription}>{demo.description}</Text>
                  <Text style={styles.demoEmail}>{demo.email}</Text>
                </View>
                <View style={styles.demoArrow}>
                  <Ionicons name="arrow-forward" size={20} color={demo.iconColor} />
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.infoNote}>
            <Ionicons name="information-circle-outline" size={18} color="#9ca3af" />
            <Text style={styles.infoText}>
              Enforcer accounts are for mobile app only. Admin/Staff have web access.
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            &copy; {new Date().getFullYear()} TEMU - El Salvador City
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  city: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
  form: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  signInButton: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    borderRadius: 10,
  },
  demoSection: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  dividerText: {
    fontSize: 12,
    color: '#9ca3af',
    paddingHorizontal: 12,
  },
  demoHint: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 16,
  },
  demoGrid: {
    gap: 12,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  demoIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  demoInfo: {
    flex: 1,
  },
  demoRole: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  demoDescription: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 2,
  },
  demoEmail: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: '#9ca3af',
  },
  demoArrow: {
    marginLeft: 8,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 10,
    marginTop: 20,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#92400e',
  },
  footer: {
    alignItems: 'center',
    marginTop: 30,
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 10,
    color: '#9ca3af',
  },
});

export default LoginScreen;