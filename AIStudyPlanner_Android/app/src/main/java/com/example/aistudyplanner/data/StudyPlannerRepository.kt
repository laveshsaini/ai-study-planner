package com.example.aistudyplanner.data

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore

class StudyPlannerRepository {
    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()

    fun saveSubject(subject: String, difficulty: String, onComplete: (Boolean) -> Unit) {
        val user = auth.currentUser
        if (user == null) {
            onComplete(false)
            return
        }
        
        val data = hashMapOf(
            "name" to subject,
            "difficulty" to difficulty
        )
        
        db.collection("users").document(user.uid).collection("subjects").add(data)
            .addOnSuccessListener { onComplete(true) }
            .addOnFailureListener { onComplete(false) }
    }
}
