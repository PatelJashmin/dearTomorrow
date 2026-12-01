import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import {
  CATEGORIES,
  ENVELOPE_COLORS,
  MOODS,
  TEXT_LIMITS,
} from "../../constants/letterOptions.js";
import { createLetter, sealLetter, updateLetter } from "../../services/api.js";
import { formatDateTime } from "../../utils/date.js";
import {
  fieldErrors,
  formValues,
  unlockTimestamp,
  validateSeal,
} from "../../utils/letter.js";
import { ConfirmDialog } from "../common/ConfirmDialog.jsx";
import styles from "./LetterForm.module.css";

function LetterForm({ letter, cancelTo = "/vault" }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => formValues(letter));
  const [draftId, setDraftId] = useState(letter?.id);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const [uncertainCreation, setUncertainCreation] = useState(false);
  const [draftUnavailable, setDraftUnavailable] = useState(false);
  const titleRef = useRef(null);
  const formRef = useRef(null);
  const requestRef = useRef(null);

  useEffect(() => {
    titleRef.current.focus({ preventScroll: true });
    return () => requestRef.current?.abort();
  }, []);

  function changeField(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
  }

  function showErrors(nextErrors) {
    setErrors(nextErrors);
    const field = Object.keys(nextErrors)[0];
    formRef.current.querySelector(`[name="${field}"]`)?.focus();
  }

  function readValues(forSealing) {
    const payload = {
      title: values.title,
      message: values.message,
      category: values.category || null,
      mood: values.mood || null,
      envelopeColor: values.envelopeColor || null,
      unlockAt: unlockTimestamp(values.unlockAt, letter?.unlockAt),
    };
    const nextErrors = forSealing ? validateSeal(payload) : {};
    if (values.unlockAt && !payload.unlockAt)
      nextErrors.unlockAt = "Choose a valid local date and time.";
    if (Object.keys(nextErrors).length) {
      showErrors(nextErrors);
      return null;
    }
    return payload;
  }

  async function save(payload, shouldSeal) {
    if (requestRef.current || uncertainCreation || draftUnavailable) return;
    const request = new AbortController();
    requestRef.current = request;
    const options = { signal: request.signal };
    setPending(true);
    setError("");
    setErrors({});

    let id = draftId;
    let saved = false;
    try {
      // Keep the returned ID before sealing so a failed seal can retry the same draft.
      const result = id
        ? await updateLetter(id, payload, options)
        : await createLetter(payload, options);
      if (request.signal.aborted) return;
      id = result.data.id;
      saved = true;
      setDraftId(id);
      if (shouldSeal) await sealLetter(id, options);
      if (request.signal.aborted) return;
      let notice = letter ? "Draft updated." : "Draft saved.";
      if (shouldSeal) notice = "Letter sealed.";
      navigate(`/letters/${id}`, { replace: shouldSeal, state: { notice } });
    } catch (failure) {
      if (request.signal.aborted) return;
      const ambiguous =
        failure.kind === "network" ||
        failure.kind === "response" ||
        failure.statusCode >= 500;
      if (!id && ambiguous) {
        setUncertainCreation(true);
        setError(
          "The draft may have been saved. Check the Letter Vault before starting another draft.",
        );
      } else if (saved && shouldSeal) {
        setError(
          `Your changes were saved as a draft. Sealing could not be confirmed. ${failure.message}`,
        );
      } else {
        setError(failure.message);
      }
      if (id && failure.statusCode === 404) {
        setDraftUnavailable(true);
      }
      setErrors(fieldErrors(failure));
      setConfirming(null);
    } finally {
      requestRef.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  }

  function submitDraft(event) {
    event.preventDefault();
    const payload = readValues(false);
    if (payload) void save(payload, false);
  }

  function confirmSeal() {
    const payload = readValues(true);
    if (payload) setConfirming(payload);
  }

  const wordCount = values.message.trim().split(/\s+/).filter(Boolean).length;
  const locked = pending || uncertainCreation || draftUnavailable;

  return (
    <>
      {error && (
        <p className="form-error" role="alert">
          {error}{" "}
          {draftId && (
            <Link to={`/letters/${draftId}`}>View the saved letter</Link>
          )}{" "}
          {uncertainCreation && <Link to="/vault">Check the Letter Vault</Link>}
        </p>
      )}
      <form
        ref={formRef}
        onSubmit={submitDraft}
        noValidate
        className={styles.form}
      >
        <fieldset
          disabled={pending}
          className={styles.fields}
          aria-label="Letter"
        >
          <div className={styles.panels}>
            <section className={styles.writing} aria-label="Write your letter">
              <label className={styles.fieldLabel} htmlFor="letter-title">
                Title
              </label>
              <input
                id="letter-title"
                className={styles.titleInput}
                ref={titleRef}
                name="title"
                value={values.title}
                onChange={changeField}
                maxLength={TEXT_LIMITS.title}
                placeholder="Give your letter a title"
                aria-invalid={Boolean(errors.title)}
                aria-describedby="title-count title-error"
              />
              <small id="title-count">
                {values.title.length} / {TEXT_LIMITS.title} characters
              </small>
              <FieldError id="title-error" message={errors.title} />

              <div className={styles.messageHeader}>
                <label className={styles.fieldLabel} htmlFor="letter-message">
                  Message
                </label>
                <small id="word-count">
                  {wordCount} {wordCount === 1 ? "word" : "words"}
                </small>
              </div>
              <p className={styles.salutation}>Dear future me,</p>
              <textarea
                id="letter-message"
                className={styles.messageInput}
                name="message"
                value={values.message}
                onChange={changeField}
                maxLength={TEXT_LIMITS.message}
                rows={11}
                aria-invalid={Boolean(errors.message)}
                aria-describedby="word-count message-error"
              />
              <FieldError id="message-error" message={errors.message} />
            </section>

            <section
              className={styles.settings}
              aria-labelledby="letter-settings"
            >
              <h2 id="letter-settings">Letter settings</h2>
              <OptionField
                name="category"
                label="Category"
                options={CATEGORIES}
                value={values.category}
                onChange={changeField}
                error={errors.category}
              />
              <OptionField
                name="mood"
                label="Mood stamp (optional)"
                options={MOODS}
                value={values.mood}
                onChange={changeField}
                error={errors.mood}
              />
              <fieldset className={styles.colours}>
                <legend>Envelope colour</legend>
                <div className={styles.swatches}>
                  {ENVELOPE_COLORS.map((colour) => (
                    <label key={colour} data-envelope={colour}>
                      <input
                        type="radio"
                        name="envelopeColor"
                        value={colour}
                        checked={values.envelopeColor === colour}
                        onChange={changeField}
                        aria-invalid={Boolean(errors.envelopeColor)}
                        aria-describedby="colour-error"
                      />
                      {colour}
                    </label>
                  ))}
                </div>
                <FieldError id="colour-error" message={errors.envelopeColor} />
              </fieldset>
              <div className={styles.field}>
                <label className={styles.fieldLabel} htmlFor="unlock-at">
                  Unlock date and time
                </label>
                <input
                  id="unlock-at"
                  type="datetime-local"
                  name="unlockAt"
                  value={values.unlockAt}
                  onChange={changeField}
                  aria-invalid={Boolean(errors.unlockAt)}
                  aria-describedby="unlock-hint unlock-error"
                />
                <small id="unlock-hint">
                  Choose when it can be opened, in your local time.
                </small>
                <FieldError id="unlock-error" message={errors.unlockAt} />
              </div>
            </section>
          </div>
        </fieldset>
        <div className={`actions ${styles.formActions}`}>
          <button className="button secondary" type="submit" disabled={locked}>
            {pending ? "Saving…" : letter ? "Save changes" : "Save as draft"}
          </button>
          <button
            className="button"
            type="button"
            disabled={locked}
            onClick={confirmSeal}
          >
            Seal letter
          </button>
          <Link to={cancelTo}>Cancel</Link>
        </div>
      </form>
      {confirming && (
        <ConfirmDialog
          title="Seal this letter?"
          confirmLabel="Seal letter"
          pending={pending}
          onCancel={() => setConfirming(null)}
          onConfirm={() => save(confirming, true)}
        >
          <p>
            Once sealed, this letter cannot be edited, deleted or opened until
            its selected unlock date.
          </p>
          <p>Unlocks {formatDateTime(confirming.unlockAt)}.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

function FieldError({ id, message }) {
  return (
    <small id={id} className="form-error" hidden={!message}>
      {message}
    </small>
  );
}

function OptionField({ name, label, options, value, onChange, error }) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel} htmlFor={name}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={name + "-error"}
      >
        <option value="">None selected</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option[0].toUpperCase() + option.slice(1)}
          </option>
        ))}
      </select>
      <FieldError id={name + "-error"} message={error} />
    </div>
  );
}

export { LetterForm };
