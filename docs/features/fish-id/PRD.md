# Photo fish identification

Anglers can ask Fishial for likely species from a photo in the existing Fish ID tab. The WDFW field guide remains available when recognition is unavailable or the angler prefers to compare markings.

## Acceptance criteria

- **FISHID-001** Selecting a photo displays it locally. An explicit Identify fish action sends a supported photo to Fishial for analysis.
- **FISHID-002** Each detected fish shows up to three matches, ordered by confidence, with common name, scientific name and confidence. Fish ID highlights the highest-confidence match for each fish. The highest-confidence match across all detections opens in the guide by default. A photo with no matches has a clear empty state.
- **FISHID-003** An invalid upload or unavailable provider produces a helpful message. Changing the photo or leaving Fish ID cancels pending recognition. Local storage keeps up to 50 completed results and their small photo previews in this browser. Fish ID shows the five newest first. **Show more** reveals the next five. Revisiting a result uses the saved response. Clearing site data or replacing or rejecting the invite clears the saved history. Suggestions never change the selected species for rules or catch notes.

- **FISHID-004** Stable and hosted Preview unlock Fish ID photo controls only after the server accepts an invite code and confirms recognition is available. Canceling or entering an incorrect code keeps the photo controls locked. The service checks authorization on every photo upload and rejects requests after the configured Fishial allowance is spent. The browser remembers verified access until site data is cleared or the server rejects it.
- **FISHID-005** Both channels load the WDFW species catalog from the API. The selected result expands the WDFW species guide and opens its profile by scientific name. Match selection and manual browsing share one profile. Users can select any displayed match to compare its guide. A match without a guide stays visible and links to the WDFW species index. Operators can update the catalog independently of the web release.
