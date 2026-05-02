package com.example.aistudyplanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SyllabusScreen(onBack: () -> Unit) {
    Scaffold(
        containerColor = BackgroundSlate,
        topBar = {
            TopAppBar(
                title = { Text("Exam Date & Syllabus", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = BackgroundSlate)
            )
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).padding(24.dp)) {
            Text("Set your exam dates to generate a study timeline.", color = TextSlate500)
            Spacer(modifier = Modifier.height(32.dp))
            
            // Placeholder for syllabus content
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceWhite)
            ) {
                Text("Select Subjects & Dates", modifier = Modifier.padding(24.dp), color = TextSlate900)
            }
            
            Spacer(modifier = Modifier.weight(1f))
            Button(
                onClick = onBack,
                modifier = Modifier.fillMaxWidth().height(56.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = PrimaryIndigo)
            ) {
                Text("Confirm", fontSize = 18.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

