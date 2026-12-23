import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  BookOpen,
  CalendarDays,
  FolderKanban,
  Grid2x2,
  Home,
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ROLE_COMBINATIONS, hasRole } from '../config/roles';
import { LoadingState } from '../components/UI';

// Auth Screens
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { VerifyOTPScreen } from '../screens/auth/VerifyOTPScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { ResetPasswordScreen } from '../screens/auth/ResetPasswordScreen';

// App Screens
import { DashboardScreen } from '../screens/dashboard/DashboardScreen';
import { ProjectsListScreen } from '../screens/projects/ProjectsListScreen';
import { ProjectDetailsScreen } from '../screens/projects/ProjectDetailsScreen';
import { ProjectFormScreen } from '../screens/projects/ProjectFormScreen';
import { GuideAllocationScreen } from '../screens/projects/GuideAllocationScreen';
import { ProjectTypesScreen } from '../screens/projects/ProjectTypesScreen';
import { TimelinesScreen } from '../screens/timeline/TimelinesScreen';
import { MeetingsListScreen } from '../screens/meetings/MeetingsListScreen';
import { MeetingDetailsScreen } from '../screens/meetings/MeetingDetailsScreen';
import { MeetingFormScreen } from '../screens/meetings/MeetingFormScreen';
import { ResourcesListScreen } from '../screens/resources/ResourcesListScreen';
import { ResourceDetailsScreen } from '../screens/resources/ResourceDetailsScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import {
  StaffListScreen,
  StudentsListScreen,
  UserManagementScreen,
} from '../screens/people/PeopleScreens';
import {
  AnalyticsScreen,
  AuditLogsScreen,
  BackupsScreen,
  SystemSettingsScreen,
} from '../screens/admin/AdminScreens';
import {
  HelpAndLegalScreen,
  ProfileScreen,
} from '../screens/profile/ProfileAndHelpScreens';
import { AllMenusScreen } from '../screens/menu/AllMenusScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function withRoleGuard<P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles: Array<'admin' | 'faculty' | 'student'>
): React.FC<P> {
  return function RoleGuardedScreen(props: P) {
    const { user } = useAuth();
    if (!hasRole(user?.role, allowedRoles)) {
      return <DashboardScreen />;
    }
    return <Component {...props} />;
  };
}

const GuardedProjectForm = withRoleGuard(ProjectFormScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedGuideAllocation = withRoleGuard(GuideAllocationScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedProjectTypes = withRoleGuard(ProjectTypesScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedUserManagement = withRoleGuard(UserManagementScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedAnalytics = withRoleGuard(AnalyticsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedAuditLogs = withRoleGuard(AuditLogsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedSystemSettings = withRoleGuard(SystemSettingsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedBackups = withRoleGuard(BackupsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);

const GuardedStudentsList = withRoleGuard(StudentsListScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);
const GuardedStaffList = withRoleGuard(StaffListScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);
const GuardedMeetingForm = withRoleGuard(MeetingFormScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);

const MainTabs: React.FC = () => {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.tabBarBorder,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={DashboardScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size - 1} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tab.Screen
        name="ProjectsTab"
        component={ProjectsListScreen}
        options={{
          title: 'Projects',
          tabBarIcon: ({ color, size }) => <FolderKanban size={size - 1} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tab.Screen
        name="MeetingsTab"
        component={MeetingsListScreen}
        options={{
          title: 'Meetings',
          tabBarIcon: ({ color, size }) => <CalendarDays size={size - 1} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tab.Screen
        name="ResourcesTab"
        component={ResourcesListScreen}
        options={{
          title: 'Resources',
          tabBarIcon: ({ color, size }) => <BookOpen size={size - 1} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tab.Screen
        name="AllMenusTab"
        component={AllMenusScreen}
        options={{
          title: 'All Menus',
          tabBarIcon: ({ color, size }) => <Grid2x2 size={size - 1} color={color} strokeWidth={1.9} />,
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <LoadingState message="Restoring secure session..." />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 240,
      }}
    >
      {!isAuthenticated ? (
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ animation: 'fade' }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          <Stack.Screen name="HelpPublic" component={HelpAndLegalScreen} />
        </>
      ) : (
        <>
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ animation: 'fade' }}
          />
          <Stack.Screen name="ProfileTab" component={ProfileScreen} />
          <Stack.Screen name="AllMenus" component={AllMenusScreen} />
          <Stack.Screen name="ProjectDetails" component={ProjectDetailsScreen} />
          <Stack.Screen name="ProjectForm" component={GuardedProjectForm} />
          <Stack.Screen name="GuideAllocation" component={GuardedGuideAllocation} />
          <Stack.Screen name="ProjectTypes" component={GuardedProjectTypes} />
          <Stack.Screen name="Timelines" component={TimelinesScreen} />
          <Stack.Screen name="MeetingDetails" component={MeetingDetailsScreen} />
          <Stack.Screen name="MeetingForm" component={GuardedMeetingForm} />
          <Stack.Screen name="ResourceDetails" component={ResourceDetailsScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="StudentsList" component={GuardedStudentsList} />
          <Stack.Screen name="StaffList" component={GuardedStaffList} />
          <Stack.Screen name="UserManagement" component={GuardedUserManagement} />
          <Stack.Screen name="Analytics" component={GuardedAnalytics} />
          <Stack.Screen name="AuditLogs" component={GuardedAuditLogs} />
          <Stack.Screen name="SystemSettings" component={GuardedSystemSettings} />
          <Stack.Screen name="Backups" component={GuardedBackups} />
          <Stack.Screen name="HelpCenter" component={HelpAndLegalScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};
