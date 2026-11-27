import { validate } from 'class-validator';
import { CreateCategoryDto } from '../dto/create-category.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';

it('accepts local uploaded images on the approved development origin', async () => {
  const create = Object.assign(new CreateCategoryDto(), {
    name: 'Electronics',
    imageUrl: 'http://localhost:3001/uploads/category.png',
  });
  const update = Object.assign(new UpdateCategoryDto(), {
    imageUrl: 'http://localhost:3001/uploads/category.png',
  });
  expect(await validate(create)).toEqual([]);
  expect(await validate(update)).toEqual([]);
});
it('allows explicit image removal on update while preserving the approved-origin constraint', async () => {
  expect(await validate(Object.assign(new UpdateCategoryDto(), { imageUrl: null }))).toEqual([]);
  const errors = await validate(
    Object.assign(new UpdateCategoryDto(), { imageUrl: 'https://unapproved.example/category.png' }),
  );
  expect(errors.some((error) => error.property === 'imageUrl')).toBe(true);
});
