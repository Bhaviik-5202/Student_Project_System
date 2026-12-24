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
import { AnimatedTabBar } from '../components/AnimatedTabBar';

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
import { ProjectGroupsScreen } from '../screens/projects/ProjectGroupsScreen';
import { GuideAllocationScreen } from '../screens/projects/GuideAllocationScreen';
import { ProjectTypesScreen } from '../screens/projects/ProjectTypesScreen';
import { TimelinesScreen } from '../screens/timeline/TimelinesScreen';
import { MeetingsListScreen } from '../screens/meetings/MeetingsListScreen';
import { MeetingsCalendarScreen } from '../screens/meetings/MeetingsCalendarScreen';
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
import { AddFacultyScreen } from '../screens/people/AddFacultyScreen';
import { AddStudentScreen } from '../screens/people/AddStudentScreen';
import {
  AnalyticsScreen,
  AuditLogsScreen,
  BackupsScreen,
  SystemSettingsScreen,
} from '../screens/admin/AdminScreens';
import { AdminControlPanelScreen } from '../screens/admin/AdminControlPanelScreen';
import { BatchOperationsScreen } from '../screens/admin/BatchOperationsScreen';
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
const GuardedAdminControlPanel = withRoleGuard(AdminControlPanelScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedBatchOperations = withRoleGuard(BatchOperationsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedUserManagement = withRoleGuard(UserManagementScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedAnalytics = withRoleGuard(AnalyticsScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);
const GuardedAuditLogs = withRoleGuard(AuditLogsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedSystemSettings = withRoleGuard(SystemSettingsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedBackups = withRoleGuard(BackupsScreen, ROLE_COMBINATIONS.ADMIN_ONLY);

const GuardedStudentsList = withRoleGuard(StudentsListScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);
const GuardedStaffList = withRoleGuard(StaffListScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);
const GuardedAddFaculty = withRoleGuard(AddFacultyScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedAddStudent = withRoleGuard(AddStudentScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedMeetingForm = withRoleGuard(MeetingFormScreen, ROLE_COMBINATIONS.ADMIN_FACULTY);

const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={DashboardScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, color }) => (
            <Home size={20} color={color} strokeWidth={focused ? 2.3 : 1.85} />
          ),
        }}
      />
      <Tab.Screen
        name="ProjectsTab"
        component={ProjectsListScreen}
        options={{
          title: 'Projects',
          tabBarIcon: ({ focused, color }) => (
            <FolderKanban size={20} color={color} strokeWidth={focused ? 2.3 : 1.85} />
          ),
        }}
      />
      <Tab.Screen
        name="MeetingsTab"
        component={MeetingsListScreen}
        options={{
          title: 'Meetings',
          tabBarIcon: ({ focused, color }) => (
            <CalendarDays size={20} color={color} strokeWidth={focused ? 2.3 : 1.85} />
          ),
        }}
      />
      <Tab.Screen
        name="ResourcesTab"
        component={ResourcesListScreen}
        options={{
          title: 'Resources',
          tabBarIcon: ({ focused, color }) => (
            <BookOpen size={20} color={color} strokeWidth={focused ? 2.3 : 1.85} />
          ),
        }}
      />
      <Tab.Screen
        name="AllMenusTab"
        component={AllMenusScreen}
        options={{
          title: 'Menus',
          tabBarIcon: ({ focused, color }) => (
            <Grid2x2 size={20} color={color} strokeWidth={focused ? 2.3 : 1.85} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { isAuthenticated, isInitializing } = useAuth();
  const { colors } = useTheme();

  if (isInitializing) {
    return <LoadingState message="Restoring secure session..." />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 240,
        contentStyle: { backgroundColor: colors.background },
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
          <Stack.Screen
            name="ProfileTab"
            component={ProfileScreen}
            options={{
              animation: 'slide_from_left',
              animationDuration: 280,
            }}
          />
          <Stack.Screen name="AllMenus" component={AllMenusScreen} />
          <Stack.Screen name="ProjectDetails" component={ProjectDetailsScreen} />
          <Stack.Screen name="ProjectForm" component={GuardedProjectForm} />
          <Stack.Screen name="ProjectGroups" component={ProjectGroupsScreen} />
          <Stack.Screen name="GuideAllocation" component={GuardedGuideAllocation} />
          <Stack.Screen name="ProjectTypes" component={GuardedProjectTypes} />
          <Stack.Screen name="Timelines" component={TimelinesScreen} />
          <Stack.Screen name="MeetingDetails" component={MeetingDetailsScreen} />
          <Stack.Screen name="MeetingsCalendar" component={MeetingsCalendarScreen} />
          <Stack.Screen name="MeetingForm" component={GuardedMeetingForm} />
          <Stack.Screen name="ResourceDetails" component={ResourceDetailsScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="StudentsList" component={GuardedStudentsList} />
          <Stack.Screen name="AddStudent" component={GuardedAddStudent} />
          <Stack.Screen name="StaffList" component={GuardedStaffList} />
          <Stack.Screen name="AddFaculty" component={GuardedAddFaculty} />
          <Stack.Screen name="AdminControlPanel" component={GuardedAdminControlPanel} />
          <Stack.Screen name="UserManagement" component={GuardedUserManagement} />
          <Stack.Screen name="Analytics" component={GuardedAnalytics} />
          <Stack.Screen name="AuditLogs" component={GuardedAuditLogs} />
          <Stack.Screen name="SystemSettings" component={GuardedSystemSettings} />
          <Stack.Screen name="Backups" component={GuardedBackups} />
          <Stack.Screen name="BatchOperations" component={GuardedBatchOperations} />
          <Stack.Screen name="HelpCenter" component={HelpAndLegalScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};
