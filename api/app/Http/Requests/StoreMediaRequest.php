<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->metadata)) {
            $decoded = json_decode($this->metadata, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $this->merge(['metadata' => $decoded]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255', Rule::unique('media', 'title')],
            'type' => ['required', 'string', Rule::in(['anime', 'manga', 'drama'])],
            'genre' => ['nullable', 'string', 'max:120'],
            'release_year' => ['nullable', 'integer', 'between:1900,2100'],
            'rating' => ['nullable', 'numeric', 'between:0,10'],
            'synopsis' => ['nullable', 'string', 'max:10000'],
            'image_url' => ['nullable', 'url', 'max:2048'],
            'file_path' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            'metadata' => ['nullable', 'array'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah terdaftar.',
            'type.required' => 'Jenis media wajib dipilih.',
            'type.in' => 'Jenis media harus anime, manga, atau drama.',
            'rating.between' => 'Rating harus berada pada rentang 0 sampai 10.',
            'file_path.image' => 'File thumbnail harus berupa gambar.',
            'file_path.mimes' => 'Format gambar harus jpg, jpeg, png, atau webp.',
            'file_path.max' => 'Ukuran gambar maksimal 10 MB (10240 KB).',
        ];
    }
}
