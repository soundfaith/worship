"use client";
import { useState } from "react";
import { Modal } from "./Modal";

export function CommunityAccessDialog({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const [agreed, setAgreed] = useState(false);
  return (
    <Modal labelledBy="community-access-title" describedBy="community-access-message" onClose={onCancel} className="confirm-modal">
      <h2 id="community-access-title" className="display text-3xl text-stone-900">Community Song Library</h2>
      <div id="community-access-message" className="mt-3 space-y-3 text-sm leading-relaxed text-stone-600">
        <p>
          These songs have been collected and used by members of our community over the years for assemblies, prayer meetings, worship gatherings, and related ministry activities.
        </p>
        <p>
          This library is provided to help community members quickly prepare presentation decks and is not intended to serve as a public lyrics repository.
        </p>
      </div>
      <label className="mt-6 flex items-start gap-3 text-sm leading-relaxed text-stone-700">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 accent-accent"
          data-initial-focus
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
        />
        <span>I confirm that I am a member of, or am participating in, the community and will use these materials only for their intended ministry purposes.</span>
      </label>
      <div className="mt-7 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-primary" disabled={!agreed} onClick={onConfirm}>Continue</button>
      </div>
    </Modal>
  );
}
