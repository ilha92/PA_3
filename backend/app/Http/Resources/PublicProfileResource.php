<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'avatarUrl' => $this->resource->profileImageUrl('avatar'),
            'bannerUrl' => $this->resource->profileImageUrl('banner'),
            'bio' => $this->bio,
        ];
    }
}
