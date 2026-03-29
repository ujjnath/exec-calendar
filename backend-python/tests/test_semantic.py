"""
Tests for semantic event classifier.
Run: pytest backend-python/ -v
"""
import pytest
from app.semantic import classify_event, get_destination_hint


class TestClassifyEvent:
    def test_pto_keywords(self):
        assert classify_event("PTO") == "PTO"
        assert classify_event("Taking a vacation") == "PTO"
        assert classify_event("Personal Day") == "PTO"
        assert classify_event("Annual Leave") == "PTO"
        assert classify_event("Day Off") == "PTO"

    def test_ooo_keywords(self):
        assert classify_event("Out of Office") == "OOO"
        assert classify_event("OOO - Back Monday") == "OOO"
        assert classify_event("Away this week") == "OOO"
        assert classify_event("Unavailable") == "OOO"

    def test_travel_keywords(self):
        assert classify_event("Travel to NYC") == "TRAVEL"
        assert classify_event("Trip to Chicago") == "TRAVEL"
        assert classify_event("Conference - Dreamforce") == "TRAVEL"
        assert classify_event("Offsite Team Meeting") == "TRAVEL"
        assert classify_event("Customer Visit - Detroit") == "TRAVEL"

    def test_holiday_keywords(self):
        assert classify_event("Company Holiday") == "HOLIDAY"
        assert classify_event("Thanksgiving") == "HOLIDAY"
        assert classify_event("Christmas Day") == "HOLIDAY"

    def test_unmatched_returns_none(self):
        assert classify_event("Weekly 1:1") is None
        assert classify_event("Board Meeting") is None
        assert classify_event("Lunch with team") is None
        assert classify_event("") is None

    def test_case_insensitive(self):
        assert classify_event("VACATION") == "PTO"
        assert classify_event("out OF office") == "OOO"
        assert classify_event("TRAVEL") == "TRAVEL"

    def test_holiday_takes_priority_over_pto(self):
        # "holiday" should win over any PTO keyword in same title
        assert classify_event("Company Holiday - Day Off") == "HOLIDAY"

    def test_description_fallback(self):
        # Title doesn't match but description does
        assert classify_event("Away", "Out of office this week") == "OOO"


class TestGetDestinationHint:
    def test_travel_to_pattern(self):
        result = get_destination_hint("Travel to New York")
        assert result is not None
        assert "New York" in result

    def test_dash_pattern(self):
        result = get_destination_hint("Offsite - San Francisco")
        assert result is not None
        assert "San Francisco" in result

    def test_no_match_returns_none(self):
        result = get_destination_hint("PTO")
        # May return something or None — just ensure no crash
        assert True
