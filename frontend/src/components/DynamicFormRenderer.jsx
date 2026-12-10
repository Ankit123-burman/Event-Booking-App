import { Controller } from "react-hook-form";
import Input from "./Input.jsx";
import "./DynamicFormRenderer.css";

const typeOptions = (field) => (field.options || []).map((option) => <option key={option} value={option}>{option}</option>);

export default function DynamicFormRenderer({ fields = [], register, control, errors = {}, preview = false }) {
  return (
    <div className="dynamic-form-fields">
      {fields.map((field) => {
        const error = errors?.[field.name]?.message;
        const name = `answers.${field.name}`;
        if (field.type === "checkbox") {
          if (preview) {
            return (
              <fieldset className="dynamic-form-choice" key={field.id || field.name}>
                <legend>{field.label}{field.required && <span> *</span>}</legend>
                {field.options?.map((option) => <label className="dynamic-form-choice__option" key={option}><input type="checkbox" disabled />{option}</label>)}
              </fieldset>
            );
          }
          return (
            <Controller
              key={field.id || field.name}
              name={name}
              control={control}
              defaultValue={[]}
              render={({ field: controlField }) => (
                <fieldset className="dynamic-form-choice">
                  <legend>{field.label}{field.required && <span> *</span>}</legend>
                  {field.options?.map((option) => (
                    <label className="dynamic-form-choice__option" key={option}>
                      <input
                        type="checkbox"
                        value={option}
                        checked={(controlField.value || []).includes(option)}
                        disabled={preview}
                        onChange={(event) => {
                          const current = controlField.value || [];
                          controlField.onChange(event.target.checked ? [...current, option] : current.filter((value) => value !== option));
                        }}
                      />
                      {option}
                    </label>
                  ))}
                  {error && <span className="form-field__error">{error}</span>}
                </fieldset>
              )}
            />
          );
        }
        if (field.type === "radio") {
          return (
            <fieldset className="dynamic-form-choice" key={field.id || field.name}>
              <legend>{field.label}{field.required && <span> *</span>}</legend>
              {field.options?.map((option) => (
                <label className="dynamic-form-choice__option" key={option}>
                  <input type="radio" value={option} disabled={preview} {...(register ? register(name) : {})} />
                  {option}
                </label>
              ))}
              {error && <span className="form-field__error">{error}</span>}
            </fieldset>
          );
        }
        if (field.type === "dropdown") {
          return <Input key={field.id || field.name} label={`${field.label}${field.required ? " *" : ""}`} as="select" error={error} inputProps={register ? register(name) : { disabled: true }}>
            <option value="">Select an option</option>{typeOptions(field)}
          </Input>;
        }
        const as = field.type === "textarea" ? "textarea" : "input";
        const type = field.type === "phone" ? "tel" : field.type === "text" || field.type === "textarea" ? undefined : field.type;
        const inputProps = register
          ? register(name, field.type === "number" ? { setValueAs: (value) => value === "" ? undefined : Number(value) } : {})
          : { disabled: true };
        return <Input key={field.id || field.name} label={`${field.label}${field.required ? " *" : ""}`} as={as} type={type} error={error} inputProps={inputProps} />;
      })}
    </div>
  );
}
