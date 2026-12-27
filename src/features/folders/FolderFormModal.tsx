import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Button, Field, Modal, TextInput } from '../../components/ui';
import { toast } from '../../lib/toast';
import type { Folder, FolderInput } from '../../types';
import { DEFAULT_FOLDER, FOLDER_COLORS, FOLDER_ICONS, FolderIcon, folderColorStyle } from './folderStyle';
import { useCreateFolder, useUpdateFolder } from './hooks';

interface FolderFormModalProps {
  /** Pasta a editar; se ausente, cria uma nova */
  folder?: Folder;
  /** Valores iniciais ao criar (ex.: a partir de uma sugestão) */
  initial?: FolderInput;
  onClose: () => void;
}

const MAX_NAME = 40;

export function FolderFormModal({ folder, initial, onClose }: FolderFormModalProps) {
  const isEdit = Boolean(folder);
  const [values, setValues] = useState<FolderInput>(
    folder ? { name: folder.name, color: folder.color, icon: folder.icon } : (initial ?? DEFAULT_FOLDER),
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const create = useCreateFolder();
  const update = useUpdateFolder();
  const saving = create.isPending || update.isPending;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const name = values.name.trim();
    if (!name) return setNameError('Dê um nome para a pasta.');
    if (name.length > MAX_NAME) return setNameError(`Use no máximo ${MAX_NAME} caracteres.`);

    const input = { ...values, name };
    const options = {
      onSuccess: () => {
        toast(isEdit ? 'Pasta atualizada' : 'Pasta criada', 'success');
        onClose();
      },
    };
    if (folder) update.mutate({ id: folder.id, input }, options);
    else create.mutate(input, options);
  }

  return (
    <Modal
      open
      title={isEdit ? 'Editar pasta' : 'Nova pasta'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="folder-form" loading={saving}>
            {isEdit ? 'Salvar' : 'Criar pasta'}
          </Button>
        </>
      }
    >
      <form id="folder-form" className="folder-form" onSubmit={onSubmit} noValidate>
        <div className="folder-preview" style={folderColorStyle(values.color)}>
          <FolderIcon icon={values.icon} color={values.color} size="lg" />
          <span>{values.name.trim() || 'Nome da pasta'}</span>
        </div>

        <Field label="Nome" error={nameError}>
          {(id, describedBy) => (
            <TextInput
              id={id}
              value={values.name}
              maxLength={MAX_NAME}
              placeholder="Ex.: Faculdade"
              aria-describedby={describedBy}
              aria-invalid={Boolean(nameError)}
              onChange={(e) => {
                setValues((v) => ({ ...v, name: e.target.value }));
                setNameError(null);
              }}
            />
          )}
        </Field>

        <fieldset className="picker">
          <legend className="field-label">Cor</legend>
          <div className="color-grid">
            {FOLDER_COLORS.map((color) => (
              <label key={color} className="color-swatch" style={folderColorStyle(color)} title={color}>
                <input
                  type="radio"
                  name="folder-color"
                  className="sr-only"
                  value={color}
                  checked={values.color === color}
                  onChange={() => setValues((v) => ({ ...v, color }))}
                />
                <span aria-hidden="true">{values.color === color && <Check size={16} strokeWidth={3} />}</span>
                <span className="sr-only">Cor {color}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="picker">
          <legend className="field-label">Ícone</legend>
          <div className="icon-grid">
            {FOLDER_ICONS.map(({ key, label, Icon }) => (
              <label key={key} className="icon-option" title={label} style={folderColorStyle(values.color)}>
                <input
                  type="radio"
                  name="folder-icon"
                  className="sr-only"
                  value={key}
                  checked={values.icon === key}
                  onChange={() => setValues((v) => ({ ...v, icon: key }))}
                />
                <span aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="sr-only">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
