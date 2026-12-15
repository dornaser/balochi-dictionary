import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';
import type { Direction } from './search.service';

@Controller('search')
export class SearchController {
  constructor(private readonly service: SearchService) {}

  @Get()
  search(
    @Query('q') q = '',
    @Query('dir') dir: Direction = 'bal',
    @Query('limit') limit = '20',
  ) {
    return this.service.search(q, dir, Math.min(Number(limit) || 20, 50));
  }
}
