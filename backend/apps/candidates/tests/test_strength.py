"""O7: profile strength v1 is deterministic and follows the documented table."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.candidates.strength import Facts, evaluate, recommended_keys, required_keys

FULL = Facts(
    full_name="Ada Example",
    city="Dubai",
    country="AE",
    headline="Data analyst",
    summary="Synthetic summary.",
    target_role="Analyst",
    career_direction="grow_current",
    desired_roles=1,
    work_arrangements=1,
    experience=1,
    education=1,
    skills=5,
    languages=1,
    has_cv=True,
)


class RuleTableTests(SimpleTestCase):
    def test_required_items_per_stage(self):
        base = ["full_name", "location", "career_stage", "skills", "cv"]
        table = {
            "": base,
            "graduate": ["full_name", "location", "career_stage", "education", "skills", "cv"],
            "experienced": [
                "full_name",
                "location",
                "career_stage",
                "headline",
                "experience",
                "skills",
                "cv",
            ],
            "career_changer": [
                "full_name",
                "location",
                "career_stage",
                "experience",
                "skills",
                "target_role",
                "cv",
            ],
            "returner": ["full_name", "location", "career_stage", "experience", "skills", "cv"],
        }
        for stage, expected in table.items():
            with self.subTest(stage=stage):
                self.assertEqual(required_keys(stage), expected)

    def test_recommended_items_exclude_required_ones(self):
        everyone = ["headline", "summary", "education", "skills_five", "languages"]
        everyone += ["preferences", "career_direction"]
        self.assertEqual(recommended_keys(""), everyone)
        self.assertNotIn("education", recommended_keys("graduate"))
        self.assertNotIn("headline", recommended_keys("experienced"))
        self.assertEqual(len(recommended_keys("returner")), 7)

    def test_score_formula(self):
        for stage in ["graduate", "experienced", "career_changer", "returner"]:
            with self.subTest(stage=stage):
                full = evaluate(Facts(**{**FULL.__dict__, "career_stage": stage}))
                self.assertEqual(full["score"], 100)
                self.assertEqual(full["missing_required"], [])
        self.assertEqual(evaluate(Facts())["score"], 0)
        # Graduate: 6 required, 6 recommended. Name, location, stage and skills met
        # (4/6), headline only (1/6): floor(70*4/6 + 30*1/6) = floor(46.67 + 5) = 51.
        partial = Facts(
            full_name="A", city="X", country="AE", career_stage="graduate", skills=1, headline="H"
        )
        result = evaluate(partial)
        self.assertEqual(result["score"], 51)
        self.assertEqual(result["missing_required"], ["education", "cv"])
        self.assertEqual(result["blocking"], ["education"])

    def test_cv_is_required_but_never_blocking(self):
        result = evaluate(Facts(**{**FULL.__dict__, "career_stage": "returner", "has_cv": False}))
        self.assertEqual(result["missing_required"], ["cv"])
        self.assertEqual(result["blocking"], [])
        self.assertLess(result["score"], 100)

    def test_deterministic_and_complete_shape(self):
        facts = Facts(full_name="A", career_stage="experienced", skills=2)
        first, second = evaluate(facts), evaluate(facts)
        self.assertEqual(first, second)
        self.assertEqual(first["version"], "profile-strength-v1")
        for item in first["required"] + first["recommended"]:
            self.assertEqual(set(item), {"key", "met", "step"})

    def test_whitespace_and_partial_location_do_not_count(self):
        result = evaluate(Facts(full_name="   ", city="Dubai"))
        self.assertIn("full_name", result["missing_required"])
        self.assertIn("location", result["missing_required"])
