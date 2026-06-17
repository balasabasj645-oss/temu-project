import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth } from '../contexts/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import EncodeViolationScreen from '../screens/EncodeViolationScreen';
import CreateViolatorScreen from '../screens/CreateViolatorScreen';
import CreateVehicleScreen from '../screens/CreateVehicleScreen';
import MyTicketsScreen from '../screens/MyTicketsScreen';
import TicketDetailScreen from '../screens/TicketDetailScreen';
import AttendanceScreen from '../screens/AttendanceScreen';

const Stack = createStackNavigator();

const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={DashboardScreen} options={{ headerShown: false }} />
            <Stack.Screen name="EncodeViolation" component={EncodeViolationScreen} options={{ title: 'Encode Violation', headerBackTitle: 'Back' }} />
            <Stack.Screen name="CreateViolator" component={CreateViolatorScreen} options={{ title: 'Create Violator', headerBackTitle: 'Back' }} />
            <Stack.Screen name="CreateVehicle" component={CreateVehicleScreen} options={{ title: 'Create Vehicle', headerBackTitle: 'Back' }} />
            <Stack.Screen name="MyTickets" component={MyTicketsScreen} options={{ title: 'My Tickets', headerBackTitle: 'Back' }} />
            <Stack.Screen name="TicketDetail" component={TicketDetailScreen} options={{ title: 'Ticket Details', headerBackTitle: 'Back' }} />
            <Stack.Screen name="Attendance" component={AttendanceScreen} options={{ title: 'Attendance', headerBackTitle: 'Back' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;