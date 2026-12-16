# Interactive technical feedback

Start the platform and open http://127.0.0.1:4173/review, or select Technical review from the dashboard.

1. Optionally enter your reviewer name and team.
2. Select the diagnostic run you actually inspected, if applicable.
3. For each of six contract topics, choose Confirmed, Changes required, Not applicable or Unable to review. Unanswered items stay Not reviewed yet.
4. Add a concrete correction or sanitized documentation example for any Changes required item.
5. Download JSON for structured follow-up or Markdown for the integration group.

Select the review basis: Source code only, Synthetic demo executed or Live API exercised. At least one reviewed item is required for export. Partial reviews can be exported. A download records progress and explicitly marks pending items. Run evidence contains only its ID, mode and configuration fingerprint. No provider response bodies are attached.

Answers remain in browser memory until the page closes. There is no automatic upload or server-side feedback storage. Download your answers before leaving and share the file through your agreed integration channel. Browser download settings determine where it is saved.

This review validates assumptions in the diagnostic prototype against the completed swap integration. It does not imply the completed integration needs to be repeated.
