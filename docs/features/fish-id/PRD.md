# Photo fish identification

Anglers can ask Fishial for likely species from a photo in the existing Fish ID tab. The manual salmon guide remains available when recognition is unavailable or the angler prefers to compare markings.

## Acceptance criteria

- **FISHID-001** Selecting a photo displays it locally. An explicit Identify fish action sends a supported photo to Fishial for analysis.
- **FISHID-002** Each detected fish has its own list of possible matches with common name, scientific name and confidence. A photo with no matches has a clear empty state.
- **FISHID-003** An invalid upload or unavailable provider produces a helpful message. Changing the photo or leaving Fish ID clears pending results. Suggestions never change the selected species for rules or catch notes.

- **FISHID-004** Hosted Preview accepts photos only from invited testers who enter a valid access code. The service rejects requests after the configured Fishial allowance is spent. The manual guide remains available.
