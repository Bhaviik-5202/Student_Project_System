import React from 'react';
import { Easing } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  BottomTabNavigationOptions,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { useReducedMotion } from 'react-native-reanimated';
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
const GuardedStaffList = withRoleGuard(StaffListScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedAddFaculty = withRoleGuard(AddFacultyScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedAddStudent = withRoleGuard(AddStudentScreen, ROLE_COMBINATIONS.ADMIN_ONLY);
const GuardedMeetingForm = withRoleGuard(MeetingFormScreen, ROLE_COMBINATIONS.ADMIN_ONLY);

const TAB_TRANSITION_SPEC = {
  animation: 'timing' as const,
  config: {
    duration: 210,
    easing: Easing.out(Easing.cubic),
  },
};

const ALL_MENU_TRANSITION_SPEC = {
  animation: 'timing' as const,
  config: {
    duration: 250,
    easing: Easing.out(Easing.cubic),
  },
};

const allMenuSceneInterpolator: NonNullable<
  BottomTabNavigationOptions['sceneStyleInterpolator']
> = ({ current }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({
      inputRange: [-1, -0.25, 0, 0.25, 1],
      outputRange: [0, 0.82, 1, 0.82, 0],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        scale: current.progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [0.92, 1, 0.92],
          extrapolate: 'clamp',
        }),
      },
      {
        translateY: current.progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [16, 0, 16],
          extrapolate: 'clamp',
        }),
      },
    ],
  },
});

const MainTabs: React.FC = () => {
  const reducedMotion = useReducedMotion();

  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? 'none' : 'shift',
        transitionSpec: reducedMotion ? undefined : TAB_TRANSITION_SPEC,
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
          animation: reducedMotion ? 'none' : 'fade',
          transitionSpec: reducedMotion ? undefined : ALL_MENU_TRANSITION_SPEC,
          sceneStyleInterpolator: reducedMotion ? undefined : allMenuSceneInterpolator,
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
  const reducedMotion = useReducedMotion();

  if (isInitializing) {
    return <LoadingState message="Restoring secure session..." />;
  }

  const navSlide = reducedMotion ? 'none' : 'ios_from_right';
  const detailAnim = reducedMotion ? 'none' : 'fade_from_bottom';
  const formAnim = reducedMotion ? 'none' : 'slide_from_bottom';
  const fadeAnim = reducedMotion ? 'none' : 'fade';
  const profileAnim = reducedMotion ? 'none' : 'slide_from_left';

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: navSlide,
        animationDuration: 240,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {!isAuthenticated ? (
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ animation: fadeAnim, animationDuration: 200 }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ animation: reducedMotion ? 'none' : 'slide_from_right' }}
          />
          <Stack.Screen
            name="VerifyOTP"
            component={VerifyOTPScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="ForgotPassword"
            component={ForgotPasswordScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="ResetPassword"
            component={ResetPasswordScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="HelpPublic"
            component={HelpAndLegalScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ animation: fadeAnim, animationDuration: 200 }}
          />
          <Stack.Screen
            name="ProfileTab"
            component={ProfileScreen}
            options={{
              animation: profileAnim,
              animationDuration: 260,
            }}
          />
          <Stack.Screen
            name="AllMenus"
            component={AllMenusScreen}
            options={{ animation: fadeAnim, animationDuration: 200 }}
          />
          <Stack.Screen
            name="ProjectDetails"
            component={ProjectDetailsScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="ProjectForm"
            component={GuardedProjectForm}
            options={{ animation: formAnim, animationDuration: 240 }}
          />
          <Stack.Screen name="ProjectGroups" component={ProjectGroupsScreen} />
          <Stack.Screen
            name="GuideAllocation"
            component={GuardedGuideAllocation}
            options={{ animation: formAnim, animationDuration: 240 }}
          />
          <Stack.Screen name="ProjectTypes" component={GuardedProjectTypes} />
          <Stack.Screen name="Timelines" component={TimelinesScreen} />
          <Stack.Screen
            name="MeetingDetails"
            component={MeetingDetailsScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen name="MeetingsCalendar" component={MeetingsCalendarScreen} />
          <Stack.Screen
            name="MeetingForm"
            component={GuardedMeetingForm}
            options={{ animation: formAnim, animationDuration: 240 }}
          />
          <Stack.Screen
            name="ResourceDetails"
            component={ResourceDetailsScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen name="StudentsList" component={GuardedStudentsList} />
          <Stack.Screen
            name="AddStudent"
            component={GuardedAddStudent}
            options={{ animation: formAnim, animationDuration: 240 }}
          />
          <Stack.Screen name="StaffList" component={GuardedStaffList} />
          <Stack.Screen
            name="AddFaculty"
            component={GuardedAddFaculty}
            options={{ animation: formAnim, animationDuration: 240 }}
          />
          <Stack.Screen
            name="AdminControlPanel"
            component={GuardedAdminControlPanel}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen name="UserManagement" component={GuardedUserManagement} />
          <Stack.Screen
            name="Analytics"
            component={GuardedAnalytics}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="AuditLogs"
            component={GuardedAuditLogs}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="SystemSettings"
            component={GuardedSystemSettings}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="Backups"
            component={GuardedBackups}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
          <Stack.Screen
            name="BatchOperations"
            component={GuardedBatchOperations}
            options={{ animation: formAnim, animationDuration: 240 }}
          />
          <Stack.Screen
            name="HelpCenter"
            component={HelpAndLegalScreen}
            options={{ animation: detailAnim, animationDuration: 220 }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};
