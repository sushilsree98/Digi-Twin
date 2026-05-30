'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateTagSchema,
  UpdateTagSchema,
  type CreateTagInput,
  type UpdateTagInput,
  type Tag,
  type TagSource,
} from '@digi-twin/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ApiPreviewPanel } from '@/components/viewer/api-preview-panel';
import { X, Plus, Trash2 } from 'lucide-react';

const COLOR_PRESETS = [
  '#6366f1',
  '#ec4899',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#ef4444',
  '#8b5cf6',
  '#14b8a6',
];

function genId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

interface CreateTagFormProps {
  mode: 'create';
  positionX: number;
  positionY: number;
  positionZ: number;
  onSubmit: (data: CreateTagInput) => Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
}

interface EditTagFormProps {
  mode: 'edit';
  tag: Tag;
  onSubmit: (data: UpdateTagInput) => Promise<void>;
  onCancel: () => void;
  onDelete: () => Promise<void>;
  isSubmitting?: boolean;
}

type TagFormProps = CreateTagFormProps | EditTagFormProps;

/** Small JSON-object editor used for per-source request headers. */
function HeadersEditor({
  value,
  onChange,
}: {
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const [text, setText] = useState(() => {
    const keys = Object.keys(value || {});
    return keys.length ? JSON.stringify(value, null, 2) : '';
  });
  const [err, setErr] = useState('');

  return (
    <div className="space-y-1">
      <Textarea
        value={text}
        placeholder='{"Authorization": "Bearer ..."}'
        className="h-16 font-mono text-xs"
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          if (!t.trim()) {
            setErr('');
            onChange({});
            return;
          }
          try {
            const parsed = JSON.parse(t);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              onChange(parsed as Record<string, string>);
              setErr('');
            } else {
              setErr('Must be a JSON object');
            }
          } catch {
            setErr('Invalid JSON');
          }
        }}
      />
      {err && <p className="text-xs text-destructive">{err}</p>}
    </div>
  );
}

export function TagForm(props: TagFormProps) {
  const isCreate = props.mode === 'create';
  const editTag = isCreate ? null : (props as EditTagFormProps).tag;
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const defaultValues: CreateTagInput = isCreate
    ? {
        label: '',
        positionX: (props as CreateTagFormProps).positionX,
        positionY: (props as CreateTagFormProps).positionY,
        positionZ: (props as CreateTagFormProps).positionZ,
        dataType: 'STATIC',
        staticValue: '',
        apiEndpoint: '',
        apiMethod: 'GET',
        apiHeaders: {},
        apiResponsePath: '',
        displayType: 'SINGLE_VALUE',
        sources: [],
        fields: [],
        chartConfig: null,
        color: '#6366f1',
      }
    : {
        label: editTag!.label,
        positionX: editTag!.positionX,
        positionY: editTag!.positionY,
        positionZ: editTag!.positionZ,
        dataType: editTag!.dataType,
        staticValue: editTag!.staticValue,
        apiEndpoint: editTag!.apiEndpoint,
        apiMethod: editTag!.apiMethod as CreateTagInput['apiMethod'],
        apiHeaders: editTag!.apiHeaders as Record<string, string>,
        apiResponsePath: editTag!.apiResponsePath,
        displayType: editTag!.displayType,
        sources: editTag!.sources ?? [],
        fields: editTag!.fields ?? [],
        chartConfig: editTag!.chartConfig ?? null,
        color: editTag!.color,
      };

  const {
    register,
    handleSubmit,
    watch,
    control,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting: formSubmitting },
  } = useForm<CreateTagInput>({
    resolver: zodResolver(
      isCreate ? CreateTagSchema : (UpdateTagSchema as unknown as typeof CreateTagSchema)
    ),
    defaultValues,
  });

  const dataType = watch('dataType');
  const displayType = watch('displayType');
  const sources = watch('sources') ?? [];
  const fields = watch('fields') ?? [];
  const chartConfig = watch('chartConfig');
  const submitting = formSubmitting || !!props.isSubmitting;

  // Seed sensible defaults when the user switches into API / a display type so
  // the editor always has at least one source / field / series to fill in.
  useEffect(() => {
    if (dataType !== 'API') return;

    let currentSources = getValues('sources') ?? [];
    if (currentSources.length === 0) {
      const seed: TagSource = {
        id: genId('src'),
        name: 'Source 1',
        endpoint: '',
        method: 'GET',
        headers: {},
      };
      currentSources = [seed];
      setValue('sources', currentSources);
    }
    const firstSourceId = currentSources[0].id;

    if (displayType === 'SINGLE_VALUE' || displayType === 'MULTI_VALUE') {
      const currentFields = getValues('fields') ?? [];
      if (currentFields.length === 0) {
        setValue('fields', [
          {
            id: genId('fld'),
            label: displayType === 'SINGLE_VALUE' ? getValues('label') || 'Value' : '',
            sourceId: firstSourceId,
            path: '',
            color: getValues('color') || '#6366f1',
          },
        ]);
      }
    }

    if (displayType === 'CHART' && !getValues('chartConfig')) {
      setValue('chartConfig', {
        sourceId: firstSourceId,
        arrayPath: '',
        xPath: '',
        xLabel: '',
        yLabel: '',
        yFields: [
          {
            id: genId('ser'),
            sourceId: firstSourceId,
            arrayPath: '',
            valuePath: '',
            label: 'Series 1',
            color: '#6366f1',
          },
        ],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataType, displayType]);

  const sourceLabel = (s: TagSource, i: number) => s.name || s.endpoint || `Source ${i + 1}`;
  const findSource = (id: string) => sources.find((s) => s.id === id);

  const addSource = () => {
    setValue('sources', [
      ...sources,
      { id: genId('src'), name: `Source ${sources.length + 1}`, endpoint: '', method: 'GET', headers: {} },
    ]);
  };

  const removeSource = (i: number) => {
    setValue(
      'sources',
      sources.filter((_, idx) => idx !== i)
    );
  };

  const addField = () => {
    setValue('fields', [
      ...fields,
      { id: genId('fld'), label: '', sourceId: sources[0]?.id ?? '', path: '', color: '#6366f1' },
    ]);
  };

  const removeField = (i: number) => {
    setValue(
      'fields',
      fields.filter((_, idx) => idx !== i)
    );
  };

  const addSeries = () => {
    const cc = getValues('chartConfig');
    if (!cc) return;
    setValue('chartConfig', {
      ...cc,
      yFields: [
        ...(cc.yFields ?? []),
        {
          id: genId('ser'),
          sourceId: sources[0]?.id ?? '',
          arrayPath: cc.arrayPath ?? '',
          valuePath: '',
          label: `Series ${(cc.yFields?.length ?? 0) + 1}`,
          color: COLOR_PRESETS[(cc.yFields?.length ?? 0) % COLOR_PRESETS.length],
        },
      ],
    });
  };

  const removeSeries = (i: number) => {
    const cc = getValues('chartConfig');
    if (!cc) return;
    setValue('chartConfig', {
      ...cc,
      yFields: (cc.yFields ?? []).filter((_, idx) => idx !== i),
    });
  };

  const onFormSubmit = async (data: CreateTagInput) => {
    const prepared: CreateTagInput = { ...data };

    if (data.dataType === 'API') {
      // Mirror the first source/field into the legacy single-endpoint columns
      // so the live proxy fallback and older displays keep working.
      const first = data.sources?.[0];
      if (first) {
        prepared.apiEndpoint = first.endpoint || '';
        prepared.apiMethod = first.method || 'GET';
        prepared.apiHeaders = first.headers || {};
      }
      prepared.apiResponsePath =
        data.displayType === 'SINGLE_VALUE' ? data.fields?.[0]?.path || '' : '';
      if (data.displayType !== 'CHART') prepared.chartConfig = null;
    } else {
      prepared.sources = [];
      prepared.fields = [];
      prepared.chartConfig = null;
    }

    if (isCreate) {
      await (props as CreateTagFormProps).onSubmit(prepared);
    } else {
      await (props as EditTagFormProps).onSubmit(prepared as UpdateTagInput);
    }
    reset();
  };

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await (props as EditTagFormProps).onDelete();
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const renderSourceSelect = (name: `fields.${number}.sourceId` | `chartConfig.sourceId` | `chartConfig.yFields.${number}.sourceId`) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Select onValueChange={field.onChange} value={field.value || undefined}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            {sources.map((s, i) => (
              <SelectItem key={s.id} value={s.id}>
                {sourceLabel(s, i)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{isCreate ? 'Add Tag' : 'Edit Tag'}</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={props.onCancel}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="label" className="text-xs">
            Label *
          </Label>
          <Input
            id="label"
            placeholder="e.g. Temperature Sensor"
            className="h-8 text-sm"
            {...register('label')}
          />
          {errors.label && <p className="text-xs text-destructive">{errors.label.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Data type *</Label>
          <Controller
            name="dataType"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STATIC">Static value</SelectItem>
                  <SelectItem value="API">Live API</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {dataType === 'STATIC' && (
          <div className="space-y-1.5">
            <Label htmlFor="staticValue" className="text-xs">
              Value
            </Label>
            <Input
              id="staticValue"
              placeholder="e.g. 42°C"
              className="h-8 text-sm"
              {...register('staticValue')}
            />
          </div>
        )}

        {dataType === 'API' && (
          <>
            <div className="space-y-1.5">
              <Label className="text-xs">Display as</Label>
              <Controller
                name="displayType"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SINGLE_VALUE">Single value</SelectItem>
                      <SelectItem value="MULTI_VALUE">Multi-value table</SelectItem>
                      <SelectItem value="CHART">Line chart</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* ─── Sources ─────────────────────────────────────────────── */}
            <div className="space-y-2 rounded-lg border p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Sources</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={addSource}
                >
                  <Plus className="h-3 w-3" />
                  Add
                </Button>
              </div>

              {sources.map((source, i) => (
                <div key={source.id} className="space-y-1.5 rounded-md border bg-muted/20 p-2">
                  <div className="flex items-center gap-1.5">
                    <Input
                      placeholder="Source name"
                      className="h-7 text-xs"
                      {...register(`sources.${i}.name`)}
                    />
                    {sources.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeSource(i)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="https://api.example.com/sensor/1"
                    className="h-7 text-xs"
                    {...register(`sources.${i}.endpoint`)}
                  />
                  {errors.sources?.[i]?.endpoint && (
                    <p className="text-xs text-destructive">
                      {errors.sources[i]?.endpoint?.message}
                    </p>
                  )}
                  <Controller
                    name={`sources.${i}.method`}
                    control={control}
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Headers (JSON)</Label>
                    <Controller
                      name={`sources.${i}.headers`}
                      control={control}
                      render={({ field }) => (
                        <HeadersEditor
                          value={(field.value as Record<string, string>) ?? {}}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* ─── Fields (single / multi) ─────────────────────────────── */}
            {(displayType === 'SINGLE_VALUE' || displayType === 'MULTI_VALUE') && (
              <div className="space-y-2 rounded-lg border p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">
                    {displayType === 'SINGLE_VALUE' ? 'Value' : 'Table fields'}
                  </span>
                  {displayType === 'MULTI_VALUE' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={addField}
                    >
                      <Plus className="h-3 w-3" />
                      Add field
                    </Button>
                  )}
                </div>

                {(displayType === 'SINGLE_VALUE' ? fields.slice(0, 1) : fields).map((field, i) => {
                  const selectedSource = findSource(field.sourceId);
                  return (
                    <div key={field.id} className="space-y-1.5 rounded-md border bg-muted/20 p-2">
                      {displayType === 'MULTI_VALUE' && (
                        <div className="flex items-center gap-1.5">
                          <Input
                            placeholder="Field label"
                            className="h-7 text-xs"
                            {...register(`fields.${i}.label`)}
                          />
                          <Controller
                            name={`fields.${i}.color`}
                            control={control}
                            render={({ field: cf }) => (
                              <input
                                type="color"
                                value={cf.value}
                                onChange={(e) => cf.onChange(e.target.value)}
                                className="h-7 w-9 shrink-0 cursor-pointer rounded border"
                              />
                            )}
                          />
                          {fields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                              onClick={() => removeField(i)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      )}
                      {sources.length > 1 && (
                        <div className="space-y-1">
                          <Label className="text-[11px] text-muted-foreground">Source</Label>
                          {renderSourceSelect(`fields.${i}.sourceId`)}
                        </div>
                      )}
                      <Input
                        placeholder="Response path (e.g. data.temperature)"
                        className="h-7 font-mono text-xs"
                        {...register(`fields.${i}.path`)}
                      />
                      {selectedSource?.endpoint && (
                        <ApiPreviewPanel
                          endpoint={selectedSource.endpoint}
                          method={selectedSource.method}
                          headers={selectedSource.headers ?? {}}
                          responsePath={field.path}
                          onPathSelect={(path) => setValue(`fields.${i}.path`, path)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* ─── Chart config ────────────────────────────────────────── */}
            {displayType === 'CHART' && chartConfig && (
              <div className="space-y-2 rounded-lg border p-2.5">
                <span className="text-xs font-medium">Chart (X axis)</span>
                {sources.length > 1 && (
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Labels source</Label>
                    {renderSourceSelect('chartConfig.sourceId')}
                  </div>
                )}
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">
                    Array path (list of points)
                  </Label>
                  <Input
                    placeholder="e.g. data.readings"
                    className="h-7 font-mono text-xs"
                    {...register('chartConfig.arrayPath')}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">
                    X label path (within each item)
                  </Label>
                  <Input
                    placeholder="e.g. timestamp"
                    className="h-7 font-mono text-xs"
                    {...register('chartConfig.xPath')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">X axis label</Label>
                    <Input
                      placeholder="e.g. Time"
                      className="h-7 text-xs"
                      {...register('chartConfig.xLabel')}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Y axis label</Label>
                    <Input
                      placeholder="e.g. Temperature (°C)"
                      className="h-7 text-xs"
                      {...register('chartConfig.yLabel')}
                    />
                  </div>
                </div>
                {(() => {
                  const labelSource = findSource(chartConfig.sourceId || sources[0]?.id || '');
                  return labelSource?.endpoint ? (
                    <ApiPreviewPanel
                      endpoint={labelSource.endpoint}
                      method={labelSource.method}
                      headers={labelSource.headers ?? {}}
                      responsePath={chartConfig.arrayPath}
                      onPathSelect={(path) => setValue('chartConfig.arrayPath', path)}
                    />
                  ) : null;
                })()}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-medium">Series (Y axis)</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={addSeries}
                  >
                    <Plus className="h-3 w-3" />
                    Add series
                  </Button>
                </div>

                {(chartConfig.yFields ?? []).map((series, i) => {
                  const seriesSource = findSource(series.sourceId || chartConfig.sourceId || sources[0]?.id || '');
                  return (
                    <div key={series.id} className="space-y-1.5 rounded-md border bg-muted/20 p-2">
                      <div className="flex items-center gap-1.5">
                        <Input
                          placeholder="Series label"
                          className="h-7 text-xs"
                          {...register(`chartConfig.yFields.${i}.label`)}
                        />
                        <Controller
                          name={`chartConfig.yFields.${i}.color`}
                          control={control}
                          render={({ field: cf }) => (
                            <input
                              type="color"
                              value={cf.value}
                              onChange={(e) => cf.onChange(e.target.value)}
                              className="h-7 w-9 shrink-0 cursor-pointer rounded border"
                            />
                          )}
                        />
                        {(chartConfig.yFields?.length ?? 0) > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => removeSeries(i)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                      {sources.length > 1 && (
                        <div className="space-y-1">
                          <Label className="text-[11px] text-muted-foreground">Source</Label>
                          {renderSourceSelect(`chartConfig.yFields.${i}.sourceId`)}
                        </div>
                      )}
                      <Input
                        placeholder="Array path (defaults to X array)"
                        className="h-7 font-mono text-xs"
                        {...register(`chartConfig.yFields.${i}.arrayPath`)}
                      />
                      <Input
                        placeholder="Value path (e.g. value)"
                        className="h-7 font-mono text-xs"
                        {...register(`chartConfig.yFields.${i}.valuePath`)}
                      />
                      {seriesSource?.endpoint && (
                        <ApiPreviewPanel
                          endpoint={seriesSource.endpoint}
                          method={seriesSource.method}
                          headers={seriesSource.headers ?? {}}
                          responsePath={series.valuePath}
                          onPathSelect={(path) =>
                            setValue(`chartConfig.yFields.${i}.valuePath`, path)
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        <div className="space-y-1.5">
          <Label className="text-xs">Color</Label>
          <Controller
            name="color"
            control={control}
            render={({ field }) => (
              <div className="flex flex-wrap gap-1.5">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="h-6 w-6 rounded-full transition-transform hover:scale-110"
                    style={{
                      backgroundColor: c,
                      outline: field.value === c ? `3px solid ${c}` : '2px solid transparent',
                      outlineOffset: '2px',
                    }}
                    onClick={() => field.onChange(c)}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            )}
          />
        </div>

        {isCreate && (
          <p className="text-xs text-muted-foreground">
            Position: ({(props as CreateTagFormProps).positionX.toFixed(3)},{' '}
            {(props as CreateTagFormProps).positionY.toFixed(3)},{' '}
            {(props as CreateTagFormProps).positionZ.toFixed(3)})
          </p>
        )}

        <div className="flex gap-2 pt-1">
          {!isCreate && (
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-8 flex-1 text-xs"
                  disabled={submitting || deleting}
                >
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete tag?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove this tag from the model.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    disabled={deleting}
                    onClick={handleConfirmDelete}
                  >
                    {deleting ? 'Deleting…' : 'Delete'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button type="submit" size="sm" className="h-8 flex-1 text-xs" disabled={submitting}>
            {submitting ? 'Saving…' : isCreate ? 'Create Tag' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
