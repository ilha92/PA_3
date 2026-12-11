<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserSearchResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'avatarUrl' => $this->avatar_path
                ? "/api/users/{$this->id}/avatar?v={$this->updated_at->timestamp}"
                : null,
        ];
    }
}
