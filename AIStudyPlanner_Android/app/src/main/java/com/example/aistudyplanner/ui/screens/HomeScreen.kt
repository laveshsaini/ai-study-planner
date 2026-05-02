package com.example.aistudyplanner.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.aistudyplanner.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onNavigateToAddSubject: () -> Unit,
    onNavigateToSyllabus: () -> Unit,
    onNavigateToPlan: () -> Unit,
    onNavigateToFocus: () -> Unit
) {
    Scaffold(
        containerColor = BackgroundSlate,
        floatingActionButton = {
            FloatingActionButton(
                onClick = onNavigateToPlan,
                containerColor = PrimaryIndigo,
                contentColor = Color.White,
                shape = CircleShape
            ) {
                Icon(Icons.Default.AutoAwesome, contentDescription = "Ask AI")
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            item { Spacer(modifier = Modifier.height(16.dp)) }

            // Header - Welcome & Streak
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Hello, Scholar! 👋", fontSize = 16.sp, color = TextSlate500)
                        Text("Let's Focus.", fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, color = TextSlate900)
                    }
                    StreakCounter(7)
                }
            }

            // Today's Progress Card
            item {
                ProgressCard(completion = 0.65f)
            }

            // Quick Actions
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ActionCard("Focus Mode", Icons.Default.Timer, SecondaryMint, Modifier.weight(1f), onClick = onNavigateToFocus)
                    ActionCard("Subjects", Icons.Default.Book, PrimaryIndigo, Modifier.weight(1f), onClick = onNavigateToAddSubject)
                }
            }

            // Today's Study Plan
            item {
                Text("Today's Plan", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = TextSlate900)
            }

            items(listOf(
                "Mathematics: Calculus II" to "10:00 AM - 11:30 AM",
                "Physics: Quantum Mechanics" to "02:00 PM - 03:30 PM",
                "Computer Science: Algorithms" to "05:00 PM - 06:30 PM"
            )) { (subject, time) ->
                StudyTaskItem(subject, time)
            }

            // Motivational Quote
            item {
                QuoteCard("Success is the sum of small efforts, repeated day in and day out.")
            }

            item { Spacer(modifier = Modifier.height(80.dp)) }
        }
    }
}

@Composable
fun StreakCounter(days: Int) {
    Row(
        modifier = Modifier
            .background(AccentAmber.copy(alpha = 0.15f), RoundedCornerShape(20.dp))
            .padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(Icons.Default.Whatshot, contentDescription = null, tint = AccentAmber, modifier = Modifier.size(18.dp))
        Spacer(modifier = Modifier.width(4.dp))
        Text("$days Days", color = AccentAmber, fontWeight = FontWeight.Bold, fontSize = 14.sp)
    }
}

@Composable
fun ProgressCard(completion: Float) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = PrimaryIndigo)
    ) {
        Row(
            modifier = Modifier.padding(24.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(contentAlignment = Alignment.Center) {
                CircularProgressIndicator(
                    progress = 1f,
                    modifier = Modifier.size(80.dp),
                    color = Color.White.copy(alpha = 0.2f),
                    strokeWidth = 8.dp
                )
                CircularProgressIndicator(
                    progress = completion,
                    modifier = Modifier.size(80.dp),
                    color = SecondaryMint,
                    strokeWidth = 8.dp
                )
                Text("${(completion * 100).toInt()}%", color = Color.White, fontWeight = FontWeight.Bold)
            }
            Spacer(modifier = Modifier.width(20.dp))
            Column {
                Text("Daily Goal", color = Color.White.copy(alpha = 0.8f), fontSize = 14.sp)
                Text("Keep it up!", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text("3/5 sessions completed", color = Color.White.copy(alpha = 0.8f), fontSize = 14.sp)
            }
        }
    }
}

@Composable
fun ActionCard(title: String, icon: ImageVector, color: Color, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        modifier = modifier,
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceWhite),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            horizontalAlignment = Alignment.Start
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .background(color.copy(alpha = 0.1f), CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = color)
            }
            Spacer(modifier = Modifier.height(12.dp))
            Text(title, fontWeight = FontWeight.Bold, color = TextSlate900)
        }
    }
}

@Composable
fun StudyTaskItem(subject: String, time: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceWhite),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Row(
            modifier = Modifier.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(10.dp)
                    .background(PrimaryIndigo, CircleShape)
            )
            Spacer(modifier = Modifier.width(16.dp))
            Column {
                Text(subject, fontWeight = FontWeight.Bold, color = TextSlate900)
                Text(time, fontSize = 14.sp, color = TextSlate500)
            }
            Spacer(modifier = Modifier.weight(1f))
            Checkbox(checked = false, onCheckedChange = {})
        }
    }
}

@Composable
fun QuoteCard(quote: String) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(Brush.horizontalGradient(listOf(SecondaryMint.copy(alpha = 0.1f), PrimaryIndigo.copy(alpha = 0.1f))))
            .padding(20.dp)
    ) {
        Text(
            text = "\"$quote\"",
            color = TextSlate900,
            fontStyle = androidx.compose.ui.text.font.FontStyle.Italic,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )
    }
}
