package com.example.aistudyplanner.ai

import java.util.Date

data class StudyPlan(
    val date: Date,
    val subject: String,
    val durationHours: Int,
    val description: String
)

class SmartTimetableGenerator {
    fun generatePlan(
        subjects: List<String>,
        difficulties: Map<String, String>,
        examDate: Date,
        dailyHoursAvailable: Int
    ): List<StudyPlan> {
        // AI Logic Simulation
        val plans = mutableListOf<StudyPlan>()
        subjects.forEach { subject ->
            plans.add(StudyPlan(Date(), subject, 2, "Study chapters of $subject"))
        }
        return plans
    }
}
