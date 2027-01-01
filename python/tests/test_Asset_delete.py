"""Unit tests for Asset.delete() recursive ordering and parallel execution."""
from __future__ import annotations

import threading
from types import SimpleNamespace
from unittest.mock import patch

import ee
import httplib2

import geetools  # noqa: F401


def test_delete_recursive_deletes_children_before_parents():
    """Verify deepest assets delete first, siblings run concurrently, and root deletes last."""
    root = ee.Asset("projects/p/assets/root")
    child_a = ee.Asset("projects/p/assets/root/a")
    child_b = ee.Asset("projects/p/assets/root/b")
    grandchild = ee.Asset("projects/p/assets/root/a/leaf")

    deleted_order: list[str] = []
    order_lock = threading.Lock()
    sibling_barrier = threading.Barrier(2, timeout=2)
    sibling_done = threading.Event()
    parent_started_before_siblings = False

    def fake_delete(asset_id: str) -> None:
        nonlocal parent_started_before_siblings
        if asset_id in {"projects/p/assets/root/a", "projects/p/assets/root/b"}:
            sibling_barrier.wait()
            if asset_id == "projects/p/assets/root/b":
                sibling_done.set()
        elif asset_id == "projects/p/assets/root" and not sibling_done.is_set():
            parent_started_before_siblings = True
        with order_lock:
            deleted_order.append(asset_id)

    try:
        with (
            patch.object(ee.Asset, "is_folder", return_value=True),
            patch.object(ee.Asset, "is_image_collection", return_value=False),
            patch.object(ee.Asset, "iterdir", return_value=[child_a, grandchild, child_b]),
            patch.object(ee.data, "deleteAsset", side_effect=fake_delete),
        ):
            result = root.delete(recursive=True, dry_run=False, max_workers=2)
    finally:
        sibling_barrier.abort()

    assert result == [
        "projects/p/assets/root/a/leaf",
        "projects/p/assets/root/a",
        "projects/p/assets/root/b",
        "projects/p/assets/root",
    ]
    assert not parent_started_before_siblings
    assert deleted_order[0] == "projects/p/assets/root/a/leaf"
    assert set(deleted_order[1:3]) == {"projects/p/assets/root/a", "projects/p/assets/root/b"}
    assert deleted_order[-1] == "projects/p/assets/root"


def test_delete_recursive_runs_serially_for_custom_httplib2_transport():
    """Verify sibling deletions run on the calling thread when httplib2.Http is configured."""
    root = ee.Asset("projects/p/assets/root")
    child_a = ee.Asset("projects/p/assets/root/a")
    child_b = ee.Asset("projects/p/assets/root/b")
    caller_thread = threading.get_ident()
    seen_threads: list[int] = []

    def fake_delete(_asset_id: str) -> None:
        seen_threads.append(threading.get_ident())

    with (
        patch.object(ee.data, "_get_state", return_value=SimpleNamespace(http_transport=httplib2.Http())),
        patch.object(ee.Asset, "is_folder", return_value=True),
        patch.object(ee.Asset, "is_image_collection", return_value=False),
        patch.object(ee.Asset, "iterdir", return_value=[child_a, child_b]),
        patch.object(ee.data, "deleteAsset", side_effect=fake_delete),
    ):
        root.delete(recursive=True, dry_run=False, max_workers=2)

    assert seen_threads == [caller_thread, caller_thread, caller_thread]


def test_delete_recursive_dry_run_does_not_call_api():
    """Verify dry_run=True lists assets without calling ee.data.deleteAsset."""
    root = ee.Asset("projects/p/assets/root")
    child = ee.Asset("projects/p/assets/root/a")

    with (
        patch.object(ee.Asset, "is_folder", return_value=True),
        patch.object(ee.Asset, "is_image_collection", return_value=False),
        patch.object(ee.Asset, "iterdir", return_value=[child]),
        patch.object(ee.data, "deleteAsset") as mock_delete,
    ):
        result = root.delete(recursive=True)

    assert result == ["projects/p/assets/root/a", "projects/p/assets/root"]
    mock_delete.assert_not_called()
