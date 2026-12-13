<?php

namespace Williamug\MaxiEditor\Tests;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Component;
use Livewire\Livewire;
use Williamug\MaxiEditor\WithMaxiEditorUploads;

class PostEditor extends Component
{
    use WithMaxiEditorUploads;

    public string $body = '<p>From the <strong>property</strong></p>';

    public array $post = ['body' => '<p>Nested</p>'];

    public function render()
    {
        return <<<'BLADE'
        <div>
            <x-maxi-editor wire:model="body" />
            <x-maxi-editor wire:model.live="post.body" preset="minimal" />
        </div>
        BLADE;
    }
}

class PostForm extends \Livewire\Form
{
    public string $body = '<p>From a form object</p>';
}

class FormObjectEditor extends Component
{
    public PostForm $form;

    public function render()
    {
        return '<div><x-maxi-editor wire:model="form.body" /></div>';
    }
}

class PlainEditor extends Component
{
    public string $body = '';

    public function render()
    {
        return '<div><x-maxi-editor wire:model="body" /></div>';
    }
}

class CustomStorageEditor extends PostEditor
{
    protected function maxiEditorUploadRules(): array
    {
        return ['image', 'max:1'];
    }

    protected function storeMaxiEditorImage(\Livewire\Features\SupportFileUploads\TemporaryUploadedFile $file): string
    {
        return 'https://images.example.test/'.$file->getClientOriginalName();
    }
}

class LivewireTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        Storage::fake('tmp-for-tests');
    }

    public function test_wire_model_editors_start_with_the_property_value(): void
    {
        $html = Livewire::test(PostEditor::class)->html();

        $this->assertStringContainsString('wire:model="body"', $html);
        $this->assertStringContainsString('&lt;p&gt;From the &lt;strong&gt;property&lt;/strong&gt;&lt;/p&gt;</textarea>', $html);
        $this->assertStringContainsString('wire:model.live="post.body"', $html);
        $this->assertStringContainsString('&lt;p&gt;Nested&lt;/p&gt;</textarea>', $html);
        $this->assertSame(2, substr_count($html, '<div wire:ignore'));
    }

    public function test_form_objects_work_with_wire_model(): void
    {
        $html = Livewire::test(FormObjectEditor::class)->html();

        $this->assertStringContainsString('wire:model="form.body"', $html);
        $this->assertStringContainsString('&lt;p&gt;From a form object&lt;/p&gt;</textarea>', $html);
    }

    public function test_uploads_are_on_only_for_components_with_the_trait(): void
    {
        $this->assertSame(2, substr_count(Livewire::test(PostEditor::class)->html(), 'data-maxi-uploads'));
        $this->assertStringNotContainsString('data-maxi-uploads', Livewire::test(PlainEditor::class)->html());
    }

    public function test_an_uploaded_image_is_stored_and_its_url_returned(): void
    {
        $component = Livewire::test(PostEditor::class)
            ->set('maxiEditorUploads.abc123', UploadedFile::fake()->image('photo.png', 20, 20));

        $result = $component->instance()->maxiEditorStoreUpload('abc123');

        $this->assertArrayHasKey('url', $result);
        $this->assertStringStartsWith('/storage/maxi-editor/', parse_url($result['url'], PHP_URL_PATH));
        $files = Storage::disk('public')->files('maxi-editor');
        $this->assertCount(1, $files);
        $this->assertStringEndsWith('.png', $files[0]);
        $this->assertSame([], $component->instance()->maxiEditorUploads);
    }

    public function test_files_that_are_not_allowed_images_are_refused(): void
    {
        $component = Livewire::test(PostEditor::class)
            ->set('maxiEditorUploads.svg1', UploadedFile::fake()->create('logo.svg', 1, 'image/svg+xml'))
            ->set('maxiEditorUploads.txt1', UploadedFile::fake()->create('notes.txt', 1, 'text/plain'));

        $svg = $component->instance()->maxiEditorStoreUpload('svg1');
        $txt = $component->instance()->maxiEditorStoreUpload('txt1');

        $this->assertArrayHasKey('error', $svg);
        $this->assertArrayHasKey('error', $txt);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_unknown_or_malformed_keys_are_refused(): void
    {
        $component = Livewire::test(PostEditor::class)->instance();

        $this->assertSame(['error' => 'The image could not be saved.'], $component->maxiEditorStoreUpload('missing'));
        $this->assertSame(['error' => 'The image could not be saved.'], $component->maxiEditorStoreUpload('../etc'));
    }

    public function test_rules_and_storage_can_be_overridden(): void
    {
        $component = Livewire::test(CustomStorageEditor::class)
            ->set('maxiEditorUploads.small', UploadedFile::fake()->image('small.png', 2, 2)->size(1))
            ->set('maxiEditorUploads.big', UploadedFile::fake()->image('big.png', 400, 400)->size(50));

        $this->assertSame(['url' => 'https://images.example.test/small.png'], $component->instance()->maxiEditorStoreUpload('small'));
        $this->assertArrayHasKey('error', $component->instance()->maxiEditorStoreUpload('big'));
    }
}
