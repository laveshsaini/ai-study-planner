package com.example.aistudyplanner.ai

class AIEngineMock {
    fun generateNotes(topic: String): String {
        return "Key points for $topic:\n1. Understand fundamentals.\n2. Practice variations."
    }

    fun generateDailyTest(subject: String): Triple<List<String>, List<String>, List<String>> {
        val mcqs = listOf("What is $subject core principle? (Option A, Option B)")
        val short = listOf("Explain $subject in 2 sentences.")
        val long = listOf("Describe the history and impact of $subject.")
        return Triple(mcqs, short, long)
    }
}
