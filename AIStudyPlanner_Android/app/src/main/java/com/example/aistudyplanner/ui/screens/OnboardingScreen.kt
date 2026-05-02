package com.example.aistudyplanner.ui.screens

import androidx.compose.animation.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.aistudyplanner.ui.theme.*

@Composable
fun OnboardingScreen(onFinish: () -> Unit) {
    var step by remember { mutableStateOf(1) }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = BackgroundSlate
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            AnimatedContent(
                targetState = step,
                transitionSpec = {
                    fadeIn() togetherWith fadeOut()
                },
                label = "OnboardingStep"
            ) { currentStep ->
                when (currentStep) {
                    1 -> IntroStep()
                    2 -> GoalsStep()
                    3 -> ExamStep()
                }
            }

            Spacer(modifier = Modifier.height(48.dp))

            Button(
                onClick = {
                    if (step < 3) step++ else onFinish()
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(60.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = PrimaryIndigo)
            ) {
                Text(
                    text = if (step < 3) "Continue" else "Get Started",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.width(8.dp))
                Icon(Icons.Default.ArrowForward, contentDescription = null)
            }
        }
    }
}

@Composable
fun IntroStep() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            modifier = Modifier
                .size(200.dp)
                .background(SecondaryMint.copy(alpha = 0.1f), RoundedCornerShape(100.dp)),
            contentAlignment = Alignment.Center
        ) {
            Text("🤖", fontSize = 80.sp) // Placeholder for AI Assistant
        }
        Spacer(modifier = Modifier.height(32.dp))
        Text(
            text = "Meet Your AI Study Buddy",
            fontSize = 28.sp,
            fontWeight = FontWeight.ExtraBold,
            color = TextSlate900,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(16.dp))
        Text(
            text = "I'll help you organize your subjects, track goals, and boost your focus.",
            fontSize = 16.sp,
            color = TextSlate500,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
fun GoalsStep() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = "What are your goals?",
            fontSize = 28.sp,
            fontWeight = FontWeight.ExtraBold,
            color = TextSlate900,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(32.dp))
        
        OutlinedTextField(
            value = "",
            onValueChange = {},
            label = { Text("Daily Study Hours") },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )
        Spacer(modifier = Modifier.height(16.dp))
        OutlinedTextField(
            value = "",
            onValueChange = {},
            label = { Text("Main Goal (e.g. Ace Finals)") },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )
    }
}

@Composable
fun ExamStep() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = "When is the big day?",
            fontSize = 28.sp,
            fontWeight = FontWeight.ExtraBold,
            color = TextSlate900,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(32.dp))
        
        Text(
            text = "Enter your upcoming exam date to generate a custom timeline.",
            fontSize = 16.sp,
            color = TextSlate500,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(32.dp))
        
        OutlinedTextField(
            value = "May 24, 2026",
            onValueChange = {},
            label = { Text("Exam Date") },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )
    }
}
