<?php

namespace Williamug\MaxiEditor;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Livewire\Attributes\Renderless;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;
use Livewire\WithFileUploads;

/**
 * Lets <x-maxi-editor> in this Livewire component upload images: pasted,
 * dropped or chosen images go through Livewire's file uploads and are stored
 * on config('maxi-editor.uploads.disk'), and the editor inserts their URL.
 *
 *   class EditPost extends Component
 *   {
 *       use WithMaxiEditorUploads;
 *       public string $body = '';
 *   }
 *
 * Override maxiEditorUploadRules() or storeMaxiEditorImage() to change the
 * validation or where images go.
 */
trait WithMaxiEditorUploads
{
    use WithFileUploads;

    /** Images uploaded by the editor and not yet stored, by upload key */
    public array $maxiEditorUploads = [];

    /**
     * Called by the editor after an upload finishes.
     *
     * @return array{url: string}|array{error: string}
     */
    #[Renderless]
    public function maxiEditorStoreUpload(string $key): array
    {
        if (! preg_match('/^[A-Za-z0-9]{1,40}$/', $key)) {
            return ['error' => 'The image could not be saved.'];
        }

        $file = $this->maxiEditorUploads[$key] ?? null;
        unset($this->maxiEditorUploads[$key]);

        if (! $file instanceof TemporaryUploadedFile) {
            return ['error' => 'The image could not be saved.'];
        }

        $validator = Validator::make(
            ['image' => $file],
            ['image' => $this->maxiEditorUploadRules()],
            [],
            ['image' => 'image'],
        );

        if ($validator->fails()) {
            $file->delete();

            return ['error' => $validator->errors()->first('image')];
        }

        return ['url' => $this->storeMaxiEditorImage($file)];
    }

    /** Validation rules for uploaded images */
    protected function maxiEditorUploadRules(): array
    {
        return config('maxi-editor.uploads.rules', ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:5120']);
    }

    /** Stores an uploaded image and returns the URL to insert */
    protected function storeMaxiEditorImage(TemporaryUploadedFile $file): string
    {
        $disk = config('maxi-editor.uploads.disk', 'public');
        $path = $file->store(config('maxi-editor.uploads.directory', 'maxi-editor'), $disk);

        return Storage::disk($disk)->url($path);
    }
}
