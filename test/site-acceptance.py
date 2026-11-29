#!/usr/bin/env python3
from __future__ import annotations

import contextlib
import json
import os
import socket
import subprocess
import time
import unittest
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import Route, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
IDENTITY = "We build custom tools that cut admin work for all businesses."
SUPPORT = (
    "If your team re-types it, reconciles it, chases it or emails it every week, "
    "we build the tool that does it instead."
)


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


@contextlib.contextmanager
def astro_server():
    port = free_port()
    env = os.environ.copy()
    process = subprocess.Popen(
        ["npm", "run", "dev", "--", "--host", "127.0.0.1", "--port", str(port)],
        cwd=ROOT,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    url = f"http://127.0.0.1:{port}"
    output: list[str] = []
    try:
        deadline = time.time() + 45
        while time.time() < deadline:
            if process.poll() is not None:
                output.extend(process.stdout.readlines() if process.stdout else [])
                raise RuntimeError("Astro exited before startup:\n" + "".join(output))
            try:
                with urlopen(url, timeout=0.5) as response:
                    if response.status == 200:
                        break
            except Exception:
                time.sleep(0.2)
        else:
            raise RuntimeError("Timed out waiting for Astro")
        yield url
    finally:
        process.terminate()
        try:
            process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=5)
        if process.stdout:
            process.stdout.close()


class SiteAcceptance(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server_context = astro_server()
        cls.base_url = cls.server_context.__enter__()
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(
            headless=True,
            executable_path="/usr/bin/google-chrome",
        )

    @classmethod
    def tearDownClass(cls) -> None:
        cls.browser.close()
        cls.playwright.stop()
        cls.server_context.__exit__(None, None, None)

    def new_page(self, width: int = 1440, height: int = 900, reduced_motion: str = "no-preference"):
        context = self.browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion=reduced_motion,
        )
        page = context.new_page()
        return context, page

    def test_a_cold_load_cls_stays_within_the_site_floor(self) -> None:
        for path in ("/", "/privacy", "/terms"):
            for theme in ("light", "dark"):
                browser = self.playwright.chromium.launch(
                    headless=True,
                    executable_path="/usr/bin/google-chrome",
                )
                context = browser.new_context(viewport={"width": 1440, "height": 900})
                context.add_init_script(
                    f"""
                    localStorage.setItem("zenaptic-theme", {json.dumps(theme)});
                    window.__cls = 0;
                    new PerformanceObserver((list) => {{
                      for (const entry of list.getEntries()) {{
                        if (!entry.hadRecentInput) window.__cls += entry.value;
                      }}
                    }}).observe({{ type: "layout-shift", buffered: true }});
                    """
                )
                page = context.new_page()
                page.goto(self.base_url + path, wait_until="networkidle")
                page.wait_for_function("document.fonts.status === 'loaded'")
                page.wait_for_timeout(500)
                self.assertLessEqual(
                    page.evaluate("window.__cls || 0"),
                    0.05,
                    f"{path} {theme} exceeded the CLS floor",
                )
                context.close()
                browser.close()

    def test_homepage_identity_content_and_metadata(self) -> None:
        context, page = self.new_page()
        requests: list[str] = []
        page.on("request", lambda request: requests.append(request.url))
        page.goto(self.base_url, wait_until="networkidle")
        page.wait_for_function("document.fonts.status === 'loaded'")

        self.assertEqual(page.title(), f"Zenaptic Labs | {IDENTITY}")
        self.assertEqual(page.locator("main h1").count(), 1)
        self.assertEqual(page.locator("main h1").inner_text(), IDENTITY)
        self.assertEqual(page.locator(".hero-copy .lede").inner_text(), SUPPORT)
        self.assertEqual(page.locator('meta[name="description"]').get_attribute("content"), f"{IDENTITY} {SUPPORT}")
        self.assertEqual(page.locator('meta[property="og:title"]').get_attribute("content"), f"Zenaptic Labs | {IDENTITY}")
        self.assertEqual(page.locator('meta[property="og:description"]').get_attribute("content"), f"{IDENTITY} {SUPPORT}")
        self.assertEqual(page.locator('meta[property="og:type"]').get_attribute("content"), "website")
        self.assertTrue(page.locator('meta[property="og:image"]').get_attribute("content").endswith("/assets/og-home.png"))

        self.assertEqual(page.locator(".project").count(), 20)
        self.assertEqual(
            page.locator(".mark-name").all_text_contents(),
            ["Microsoft", "AWS", "Bayer", "PFU America"],
        )
        self.assertEqual(page.locator(".case-pair").count(), 7)
        tlc_pair = page.locator('.case-pair:has(a[href="#tlc"])')
        self.assertIn(
            "Duplicate bill-of-lading numbers are caught before they are created.",
            tlc_pair.inner_text(),
        )
        self.assertNotIn("37 duplicate", tlc_pair.inner_text())

        retrolux_pair = page.locator('.case-pair:has(a[href="#retrolux"])')
        self.assertEqual(retrolux_pair.locator(".case-copy p").count(), 1)
        self.assertEqual(retrolux_pair.locator(".case-label").inner_text(), "AFTER")
        self.assertNotIn("Before state not recorded", retrolux_pair.inner_text())

        data_room = page.locator(
            ".room",
            has=page.get_by_role("heading", name="Data, document & workflow systems", exact=True),
        )
        self.assertEqual(
            data_room.evaluate("element => getComputedStyle(element).backgroundColor"),
            "rgb(231, 238, 233)",
        )
        self.assertIn(
            "underline",
            page.locator("a.case-title").first.evaluate(
                "element => getComputedStyle(element).textDecorationLine",
            ),
        )

        self.assertEqual(page.locator(".case-quotes blockquote").count(), 2)
        self.assertEqual(page.locator(".founder-name").inner_text(), "Sung-Hyun Kang")
        self.assertIn("10+ years as an engineer at Microsoft, GE Healthcare, Bayer and PFU America", page.locator("#founder").inner_text())

        body_text = page.locator("body").inner_text()
        for banned in ("EMPTY SLOT", "pending Sung", "to be supplied", "Working address goes here", "PUBLIC COPY PENDING"):
            self.assertNotIn(banned.lower(), body_text.lower())
        self.assertNotIn("mailto:", page.content().lower())
        self.assertNotIn("tel:", page.content().lower())
        self.assertEqual(page.locator("footer a[aria-label*='social' i]").count(), 0)
        self.assertFalse(any("fonts.googleapis.com" in request or "fonts.gstatic.com" in request for request in requests))
        context.close()

    def test_theme_motion_drawer_and_mobile_overflow(self) -> None:
        context, page = self.new_page(390, 844)
        page.goto(self.base_url, wait_until="networkidle")
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth - window.innerWidth"), 0)

        page.locator("#themeToggle").click()
        self.assertEqual(page.locator("html").get_attribute("data-theme"), "dark")
        self.assertEqual(page.evaluate("localStorage.getItem('zenaptic-theme')"), "dark")
        self.assertEqual(
            page.locator("#themeToggle").evaluate(
                "element => getComputedStyle(element).borderTopColor",
            ),
            "rgb(255, 125, 18)",
        )

        node = page.locator(".node")
        self.assertEqual(node.evaluate("element => getComputedStyle(element).animationPlayState"), "running")
        page.locator("#pauseMotion").click()
        self.assertEqual(page.locator("#pauseMotion").get_attribute("aria-pressed"), "true")
        self.assertEqual(node.evaluate("element => getComputedStyle(element).animationPlayState"), "paused")

        page.locator("#menuToggle").click()
        self.assertEqual(page.locator("#menuToggle").get_attribute("aria-expanded"), "true")
        self.assertTrue(page.locator("#mobileDrawer").is_visible())
        page.keyboard.press("Escape")
        self.assertFalse(page.locator("#mobileDrawer").is_visible())
        context.close()

        reduced_context, reduced_page = self.new_page(390, 844, "reduce")
        reduced_page.goto(self.base_url, wait_until="networkidle")
        self.assertEqual(
            reduced_page.locator(".node").evaluate("element => getComputedStyle(element).animationName"),
            "none",
        )
        reduced_context.close()

    def test_contact_form_keeps_validation_and_backend_contract_without_email(self) -> None:
        context, page = self.new_page()
        requests: list[dict] = []

        def handle_route(route: Route) -> None:
            requests.append(json.loads(route.request.post_data or "{}"))
            route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps({"ok": True, "message": "Thank you for reaching out! We have received your Query and will get back to you shortly."}),
            )

        page.route("**/api/route", handle_route)
        page.goto(f"{self.base_url}/#contact", wait_until="networkidle")
        page.locator('input[name="email"]').fill("not-an-email")
        page.locator('button[type="submit"]').click()
        self.assertEqual(requests, [])
        self.assertIn("Please enter a valid email", page.locator("[role='status']").inner_text())

        page.locator('textarea[name="projectDescription"]').fill("We re-key the same weekly report.")
        page.locator('input[name="name"]').fill("Test User")
        page.locator('input[name="email"]').fill("test@example.com")
        page.locator('input[name="companyName"]').fill("Example Co")
        page.locator('select[name="budget"]').select_option("Prefer not to say")
        page.locator('button[type="submit"]').click()
        page.wait_for_function("document.querySelector('[role=status]')?.textContent.includes('Thank you for reaching out!')")

        self.assertEqual(requests, [{
            "name": "Test User",
            "email": "test@example.com",
            "companyName": "Example Co",
            "budget": "Prefer not to say",
            "projectDescription": "We re-key the same weekly report.",
        }])
        self.assertEqual(page.locator('input[name="email"]').input_value(), "")
        context.close()

    def test_service_is_a_permanent_redirect(self) -> None:
        context, _page = self.new_page()
        response = context.request.get(f"{self.base_url}/Service", max_redirects=0)
        self.assertEqual(response.status, 301)
        self.assertEqual(response.headers.get("location"), "/")
        context.close()

    def test_plans_and_legal_pages(self) -> None:
        context, page = self.new_page()
        page.goto(self.base_url, wait_until="networkidle")
        self.assertEqual(
            page.locator(".plan h3").all_text_contents(),
            ["Regular Development Plan", "Expedited Development"],
        )
        self.assertEqual(page.locator(".plan").nth(0).locator("summary").all_text_contents(), [
            "Dedicated Team",
            "Weekly Deliverables",
            "Unlimited Requests & Revisions",
            "Transparent Progress Tracking",
            "Monthly Strategy Sessions",
            "Standard Turnaround Time",
            "Detailed Documentation",
        ])
        self.assertEqual(page.locator(".plan").nth(1).locator("summary").all_text_contents(), [
            "Priority Queue",
            "Accelerated Turnaround Time",
            "Dedicated Team",
            "Real-Time Communication",
            "Custom Integrations",
            "Flexible Strategy Sessions",
            "Comprehensive Reporting",
        ])

        for path, heading, marker in (
            ("/privacy", "Privacy Policy", "This Privacy Policy describes Our policies and procedures"),
            ("/terms", "Terms and Conditions", "Please read these terms and conditions carefully"),
        ):
            page.goto(self.base_url + path, wait_until="networkidle")
            self.assertEqual(page.locator("main h1").count(), 1)
            self.assertEqual(page.locator("main h1").inner_text(), heading)
            self.assertIn(marker, page.locator("main").inner_text())
            self.assertEqual(page.locator("header.site-header").count(), 1)
            self.assertEqual(page.locator("footer.site-footer").count(), 1)
        context.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
