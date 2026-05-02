package com.example.aistudyplanner.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.aistudyplanner.ui.theme.*

@Composable
fun FocusModeScreen(onBack: () -> Unit) {
    var isRunning by remember { mutableStateOf(false) }
    var timeLeft by remember { mutableStateOf("25:00") }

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
            // Top Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .offset(y = (-100).dp),
                horizontalArrangement = Arrangement.End
            ) {
                IconButton(onClick = onBack) {
                    Icon(Icons.Default.Close, contentDescription = "Exit", tint = TextSlate500)
                }
            }

            Text(
                text = "FOCUSING ON",
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                color = TextSlate500,
                letterSpacing = 2.sp
            )
            Text(
                text = "Mathematics",
                fontSize = 24.sp,
                fontWeight = FontWeight.ExtraBold,
                color = TextSlate900
            )

            Spacer(modifier = Modifier.height(64.dp))

            // Timer Ring
            Box(
                modifier = Modifier
                    .size(280.dp)
                    .clip(CircleShape)
                    .background(SurfaceWhite),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator(
                    progress = 0.7f,
                    modifier = Modifier.fillMaxSize(0.9f),
                    color = PrimaryIndigo,
                    strokeWidth = 12.dp,
                    trackColor = BackgroundSlate
                )
                Text(
                    text = timeLeft,
                    fontSize = 64.sp,
                    fontWeight = FontWeight.Light,
                    color = TextSlate900
                )
            }

            Spacer(modifier = Modifier.height(64.dp))

            // Control Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = { isRunning = !isRunning },
                    modifier = Modifier
                        .size(80.dp)
                        .background(if (isRunning) Color.Transparent else PrimaryIndigo, CircleShape)
                        .let { if (isRunning) it.border(2.dp, PrimaryIndigo, CircleShape) else it }
                ) {
                    Icon(
                        imageVector = if (isRunning) Icons.Default.Pause else Icons.Default.PlayArrow,
                        contentDescription = if (isRunning) "Pause" else "Start",
                        tint = if (isRunning) PrimaryIndigo else Color.White,
                        modifier = Modifier.size(40.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(32.dp))

            Text(
                text = "Stay focused for 25 minutes to complete this session.",
                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                color = TextSlate500,
                fontSize = 14.sp,
                modifier = Modifier.padding(horizontal = 32.dp)
            )
        }
    }
}
