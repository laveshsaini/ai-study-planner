package com.example.aistudyplanner.ui.screens

import androidx.compose.runtime.Composable
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController

@Composable
fun MainAppNavigation() {
    val navController = rememberNavController()

    NavHost(navController = navController, startDestination = "onboarding") {
        composable("onboarding") {
            OnboardingScreen(
                onFinish = {
                    navController.navigate("home") {
                        popUpTo("onboarding") { inclusive = true }
                    }
                }
            )
        }
        composable("auth") {
            AuthScreen(
                onNavigateToHome = {
                    navController.navigate("home") {
                        popUpTo("auth") { inclusive = true }
                    }
                }
            )
        }
        composable("home") {
            HomeScreen(
                onNavigateToAddSubject = { navController.navigate("add_subject") },
                onNavigateToSyllabus = { navController.navigate("syllabus") },
                onNavigateToPlan = { navController.navigate("ai_planner") },
                onNavigateToFocus = { navController.navigate("focus_mode") }
            )
        }
        composable("ai_planner") {
            AIPlannerScreen(onBack = { navController.popBackStack() })
        }
        composable("focus_mode") {
            FocusModeScreen(onBack = { navController.popBackStack() })
        }
        composable("add_subject") {
            AddSubjectScreen(onBack = { navController.popBackStack() })
        }
        composable("syllabus") {
            SyllabusScreen(onBack = { navController.popBackStack() })
        }
        composable("dashboard") {
            DashboardScreen(onBack = { navController.popBackStack() })
        }
    }

}
