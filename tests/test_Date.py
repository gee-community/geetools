"""Test the Date class methods."""
from datetime import datetime as dt
from zoneinfo import ZoneInfo

import ee
import pytest

import geetools  # noqa: F401


class TestToDatetime:
    """Test the toDatetime method."""

    def test_to_datetime(self, date_instance):
        py_dt = date_instance.geetools.to_datetime()
        assert py_dt == dt(2020, 1, 1, tzinfo=ZoneInfo("UTC"))

    def test_to_datetime_timezone(self, date_instance):
        tz = ZoneInfo("America/Buenos_Aires")
        py_dt = date_instance.geetools.to_datetime(tz)
        # Buenos Aires time is -3
        assert py_dt == dt(2019, 12, 31, 21, tzinfo=tz)

    def test_to_datetime_str_timezone(self, date_instance):
        str_tz = "America/Buenos_Aires"
        py_dt = date_instance.geetools.to_datetime(str_tz)
        # Buenos Aires time is -3
        assert py_dt == dt(2019, 12, 31, 21, tzinfo=ZoneInfo(str_tz))


class TestGetUnitSinceEpoch:
    """Test the getUnitSinceEpoch method."""

    def test_unit_since_epoch(self, date_instance):
        unit = date_instance.geetools.getUnitSinceEpoch("year")
        assert unit.getInfo() >= 49  # 2020 - 1970

    def test_wrong_unit(self, date_instance):
        with pytest.raises(ValueError):
            date_instance.geetools.getUnitSinceEpoch("foo")


class TestFromEpoch:
    """Test the fromEpoch method."""

    def test_from_epoch(self):
        date = ee.Date.geetools.fromEpoch(49, "year")
        assert date.format("YYYY-MM-DD").getInfo() == "2019-01-01"

    def test_wrong_unit(self):
        with pytest.raises(ValueError):
            ee.Date.geetools.fromEpoch(49, "foo")


class TestFromDOY:
    """Test the fromDOY method."""

    def test_from_doy(self):
        date = ee.Date.geetools.fromDOY(1, 2020)
        assert date.format("YYYY-MM-DD").getInfo() == "2020-01-01"

    def test_wrong_year(self):
        # check GEE can use year < EPOCH
        date = ee.Date.geetools.fromDOY(1, 3)
        assert date.format("YYYY-MM-DD").getInfo() == "0003-01-01"


class TestToDOY:
    """Test the toDOY method."""

    def test_to_doy(self):
        doy = ee.Date("2025-04-09").geetools.toDOY()
        assert doy.getInfo() == 99

    def test_to_doy_leap(self):
        doy = ee.Date("2020-03-01").geetools.toDOY()
        assert doy.getInfo() == 60

    def test_to_doy_non_leap(self):
        doy = ee.Date("2021-03-01").geetools.toDOY()
        assert doy.getInfo() == 60


class TestIsLeap:
    """Test the isLeap method."""

    def test_is_leap_1992(self):
        leap = ee.Date("1992-01-01").geetools.isLeap()
        assert leap.getInfo() == 1

    def test_is_leap_2000(self):
        leap = ee.Date("2000-01-01").geetools.isLeap()
        assert leap.getInfo() == 1

    def test_is_leap_1900(self):
        leap = ee.Date("1900-01-01").geetools.isLeap()
        assert leap.getInfo() == 0


class TestNow:
    """Test the now method."""

    def test_now(self):
        date = ee.Date.geetools.now()
        assert date.getInfo() is not None

    def test_now_uses_utc_timezone(self, monkeypatch):
        from datetime import timezone

        class FixedDateTime:
            @staticmethod
            def now(tz=None):
                assert tz is timezone.utc
                return dt(2020, 1, 1, tzinfo=timezone.utc)

        monkeypatch.setattr("geetools.ee_date.datetime", FixedDateTime)
        date = ee.Date.geetools.now()
        assert date.millis().getInfo() == 1577836800000

    def test_now_accepts_custom_timezone(self, monkeypatch):
        from datetime import timedelta, timezone

        custom_tz = timezone(timedelta(hours=2))

        class FixedDateTime:
            @staticmethod
            def now(tz=None):
                assert tz is custom_tz
                return dt(2020, 1, 1, 2, 0, tzinfo=custom_tz)

        monkeypatch.setattr("geetools.ee_date.datetime", FixedDateTime)
        date = ee.Date.geetools.now(tz=custom_tz)
        assert date.millis().getInfo() == 1577836800000
