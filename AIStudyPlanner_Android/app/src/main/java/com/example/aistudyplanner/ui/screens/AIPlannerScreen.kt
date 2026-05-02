package com.example.aistudyplanner.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.aistudyplanner.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AIPlannerScreen(onBack: () -> Unit) {
    var message by remember { mutableStateOf("") }

    Scaffold(
        containerColor = BackgroundSlate,
        topBar = {
            TopAppBar(
                title = { Text("AI Study Planner", fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = BackgroundSlate)
            )
        },
        bottomBar = {
            ChatInput(
                value = message,
                onValueChange = { message = it },
                onSend = { message = "" }
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item { Spacer(modifier = Modifier.height(8.dp)) }
            
            item { 
                AIChatBubble("Hi! I've analyzed your subjects. Should I generate a study schedule for your upcoming exams?")
            }

            item {
                Text("Proposed Schedule", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = TextSlate900)
            }

            items(listOf(
                "Linear Algebra" to "2 Hours (High Priority)",
                "Data Structures" to "1.5 Hours (Medium Priority)",
                "Thermodynamics" to "1 Hour (Concept Review)"
            )) { (subject, info) ->
                SubjectBlock(subject, info)
            }
            
            item { Spacer(modifier = Modifier.height(100.dp)) }
        }
    }
}

@Composable
fun AIChatBubble(text: String) {
    Card(
        modifier = Modifier.fillMaxWidth(0.85f),
        shape = RoundedCornerShape(topStart = 0.dp, topEnd = 20.dp, bottomStart = 20.dp, bottomEnd = 20.dp),
        colors = CardDefaults.cardColors(containerColor = PrimaryIndigo)
    ) {
        Text(
            text = text,
            modifier = Modifier.padding(16.dp),
            color = Color.White,
            fontSize = 15.sp
        )
    }
}

@Composable
fun SubjectBlock(subject: String, info: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceWhite),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(subject, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = TextSlate900)
            Spacer(modifier = Modifier.height(4.dp))
            Text(info, color = SecondaryMintDark, fontSize = 14.sp, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
fun ChatInput(value: String, onValueChange: (String) -> Unit, onSend: () -> Unit) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shadowElevation = 8.dp,
        color = SurfaceWhite
    ) {
        Row(
            modifier = Modifier
                .padding(16.dp)
                .navigationBarsPadding()
                .imePadding(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = value,
                onValueChange = onValueChange,
                placeholder = { Text("Ask AI to adjust your plan...") },
                modifier = Modifier.weight(1f),
                shape = RoundedCornerShape(24.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    unfocusedBorderColor = Color.Transparent,
                    focusedBorderColor = Color.Transparent,
                    unfocusedContainerColor = BackgroundSlate,
                    focusedContainerColor = BackgroundSlate
                )
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = onSend,
                colors = IconButtonDefaults.iconButtonColors(containerColor = PrimaryIndigo, contentColor = Color.White),
                modifier = Modifier.size(48.dp)
            ) {
                Icon(Icons.Default.Send, contentDescription = "Send")
            }
        }
    }
}
